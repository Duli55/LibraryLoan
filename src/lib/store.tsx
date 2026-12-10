import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import * as mock from '../data/mock';
import type { Book, Loan, Member, PastLoan, Reservation, Transaction, User } from '../data/types';
import { addDays, daysBetween, formatShort, nowTime } from './dates';

/**
 * App state + actions, kept in memory (resets on page reload).
 * Each action mirrors an API endpoint the backend will need later, e.g.
 *   borrow(bookId)      → POST /loans
 *   renew(loanId)       → POST /loans/:id/renew
 *   reserve(bookId)     → POST /reservations
 *   issue / returnCopy  → POST /desk/issue, POST /desk/return
 */

export type Tone = 'success' | 'warning' | 'danger' | 'neutral';
export type Result = { ok: true; message: string } | { ok: false; message: string };

interface State {
  books: Book[];
  members: Member[];
  loans: Loan[];
  pastLoans: PastLoan[];
  reservations: Reservation[];
  transactions: Transaction[];
  loansToday: number;
  returnsToday: number;
}

const TODAY = mock.TODAY;
let idCounter = 100;
const newId = (prefix: string) => `${prefix}-${++idCounter}`;

const SESSION_KEY = 'libraloan.user';

function loadUser(): User | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function saveUser(user: User | null) {
  try {
    if (user) sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable: stay signed in for this tab only */
  }
}

function initialState(): State {
  // structuredClone so actions never mutate the mock module.
  return structuredClone({
    books: mock.books,
    members: mock.members,
    loans: mock.loans,
    pastLoans: mock.pastLoans,
    reservations: mock.reservations,
    transactions: mock.transactions,
    loansToday: mock.BASE_LOANS_TODAY,
    returnsToday: mock.BASE_RETURNS_TODAY,
  });
}

/* ---------- pure helpers (usable in any component) ---------- */

export function availability(book: Book, reservations: Reservation[], loans: Loan[]) {
  const total = book.copies.length;
  const available = book.copies.filter((c) => c.status === 'in').length;
  const holds = reservations.filter((r) => r.bookId === book.id).length;
  const held = book.copies.some((c) => c.status === 'held');
  // Earliest due date that hasn't passed yet (overdue copies have no reliable return date).
  const nextDue = loans
    .filter((l) => l.bookId === book.id && l.dueDate >= TODAY)
    .map((l) => l.dueDate)
    .sort()[0];

  let label: string;
  let tone: Tone;
  if (available > 0) {
    label = `${available} of ${total} ${total === 1 ? 'copy' : 'copies'} available`;
    tone = 'success';
  } else if (held) {
    label = `Unavailable · ${holds} ${holds === 1 ? 'hold' : 'holds'}`;
    tone = 'danger';
  } else {
    label = nextDue ? `All copies on loan · back ${formatShort(nextDue)}` : 'All copies on loan';
    tone = 'warning';
  }
  return { total, available, holds, label, tone };
}

export function loanStatus(loan: Loan): { label: string; tone: Tone; daysLeft: number } {
  const daysLeft = daysBetween(TODAY, loan.dueDate);
  if (daysLeft < 0) {
    const n = -daysLeft;
    return { label: `Overdue ${n} ${n === 1 ? 'day' : 'days'}`, tone: 'danger', daysLeft };
  }
  if (daysLeft === 0) return { label: 'Due today', tone: 'warning', daysLeft };
  if (daysLeft <= 7) return { label: `Due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`, tone: 'warning', daysLeft };
  return { label: 'On time', tone: 'success', daysLeft };
}

export function fineFor(loan: Loan): number {
  const late = -daysBetween(TODAY, loan.dueDate);
  return late > 0 ? late * mock.DAILY_FINE : 0;
}

/* ---------- context ---------- */

interface Store extends State {
  today: string;
  user: User | null;
  currentMember: Member | null;
  getBook: (id: string) => Book | undefined;
  getMember: (id: string) => Member | undefined;
  findCopy: (barcode: string) => { book: Book; copyLabel: string } | undefined;
  signIn: (idOrEmail: string, password: string, staff: boolean) => Result;
  signOut: () => void;
  borrow: (bookId: string) => Result;
  renew: (loanId: string) => Result;
  reserve: (bookId: string) => Result;
  cancelReservation: (reservationId: string) => Result;
  pickUp: (reservationId: string) => Result;
  issue: (memberId: string, barcode: string) => Result;
  returnCopy: (barcode: string) => Result;
  sendReminders: () => Result;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [user, setUser] = useState<User | null>(loadUser);

  const store = useMemo<Store>(() => {
    const getBook = (id: string) => state.books.find((b) => b.id === id);
    const getMember = (id: string) => state.members.find((m) => m.id === id);
    const currentMember = user ? getMember(user.memberId) ?? null : null;

    const findCopy = (barcode: string) => {
      const code = barcode.trim().toUpperCase();
      for (const book of state.books) {
        const copy = book.copies.find((c) => c.barcode === code);
        if (copy) return { book, copyLabel: copy.label };
      }
      return undefined;
    };

    const setCopyStatus = (books: Book[], barcode: string, status: Book['copies'][number]['status']) =>
      books.map((b) => ({
        ...b,
        copies: b.copies.map((c) => (c.barcode === barcode ? { ...c, status } : c)),
      }));

    /** Shared by member self-checkout and the librarian desk. */
    const checkout = (memberId: string, bookId: string, barcode: string): Result => {
      const member = getMember(memberId);
      const book = getBook(bookId);
      if (!member || !book) return { ok: false, message: 'Member or book not found.' };
      const active = state.loans.filter((l) => l.memberId === memberId);
      if (active.length >= mock.MAX_LOANS) return { ok: false, message: `${member.name} already has ${mock.MAX_LOANS} loans.` };
      if (active.some((l) => l.bookId === bookId)) return { ok: false, message: `${member.name} already has this book.` };

      const dueDate = addDays(TODAY, book.loanPeriodDays);
      setState((s) => ({
        ...s,
        books: setCopyStatus(s.books, barcode, 'out'),
        loans: [...s.loans, { id: newId('ln'), bookId, barcode, memberId, borrowedOn: TODAY, dueDate }],
        reservations: s.reservations.filter((r) => !(r.bookId === bookId && r.memberId === memberId)),
        transactions: [{ id: newId('tx'), memberId, bookId, action: 'Borrowed', time: nowTime() }, ...s.transactions],
        loansToday: s.loansToday + 1,
      }));
      return { ok: true, message: `${book.title} issued. Due ${formatShort(dueDate)}.` };
    };

    return {
      ...state,
      today: TODAY,
      user,
      currentMember,
      getBook,
      getMember,
      findCopy,

      signIn(idOrEmail, password, staff) {
        const key = idOrEmail.trim().toLowerCase();
        const member = state.members.find((m) => m.id.toLowerCase() === key || m.email.toLowerCase() === key);
        if (!member) return { ok: false, message: 'No account matches that library ID or email.' };
        if (!password) return { ok: false, message: 'Enter your password.' };
        // Mock auth: any non-empty password works. Real checks happen in the backend.
        if (staff && member.role !== 'librarian') return { ok: false, message: 'That account is not a staff account.' };
        if (!staff && member.role === 'librarian') return { ok: false, message: 'Use “Staff sign in” for librarian accounts.' };
        const next = { memberId: member.id };
        setUser(next);
        saveUser(next);
        return { ok: true, message: `Welcome, ${member.name.split(' ')[0]}` };
      },

      signOut() {
        setUser(null);
        saveUser(null);
      },

      borrow(bookId) {
        if (!currentMember) return { ok: false, message: 'Sign in first.' };
        const book = getBook(bookId);
        const copy = book?.copies.find((c) => c.status === 'in');
        if (!book || !copy) return { ok: false, message: 'No copies available. Reserve it instead.' };
        return checkout(currentMember.id, bookId, copy.barcode);
      },

      renew(loanId) {
        const loan = state.loans.find((l) => l.id === loanId);
        const member = loan && getMember(loan.memberId);
        if (!loan || !member) return { ok: false, message: 'Loan not found.' };
        if (loanStatus(loan).daysLeft < 0) return { ok: false, message: 'Overdue items must be returned, not renewed.' };
        if (member.renewalsLeft <= 0) return { ok: false, message: 'No renewals left this semester.' };
        if (state.reservations.some((r) => r.bookId === loan.bookId && r.memberId !== loan.memberId))
          return { ok: false, message: 'Someone has reserved this book, so it can’t be renewed.' };
        const book = getBook(loan.bookId)!;
        const dueDate = addDays(loan.dueDate, book.loanPeriodDays);
        setState((s) => ({
          ...s,
          loans: s.loans.map((l) => (l.id === loanId ? { ...l, dueDate } : l)),
          members: s.members.map((m) => (m.id === member.id ? { ...m, renewalsLeft: m.renewalsLeft - 1 } : m)),
        }));
        return { ok: true, message: `Renewed. New due date ${formatShort(dueDate)}.` };
      },

      reserve(bookId) {
        if (!currentMember) return { ok: false, message: 'Sign in first.' };
        const book = getBook(bookId);
        if (!book) return { ok: false, message: 'Book not found.' };
        if (state.reservations.some((r) => r.bookId === bookId && r.memberId === currentMember.id))
          return { ok: false, message: 'You already reserved this book.' };
        if (state.loans.some((l) => l.bookId === bookId && l.memberId === currentMember.id))
          return { ok: false, message: 'You already have this book.' };
        setState((s) => ({
          ...s,
          reservations: [...s.reservations, { id: newId('rs'), bookId, memberId: currentMember.id, placedOn: TODAY, status: 'waiting' }],
        }));
        return { ok: true, message: `Reserved ${book.title}. We'll let you know when it's ready.` };
      },

      cancelReservation(reservationId) {
        const res = state.reservations.find((r) => r.id === reservationId);
        if (!res) return { ok: false, message: 'Reservation not found.' };
        setState((s) => {
          let books = s.books;
          // A cancelled "ready" hold frees its copy.
          if (res.status === 'ready') {
            const held = s.books.find((b) => b.id === res.bookId)?.copies.find((c) => c.status === 'held');
            if (held) books = setCopyStatus(books, held.barcode, 'in');
          }
          return { ...s, books, reservations: s.reservations.filter((r) => r.id !== reservationId) };
        });
        return { ok: true, message: 'Reservation cancelled.' };
      },

      pickUp(reservationId) {
        const res = state.reservations.find((r) => r.id === reservationId);
        const copy = res && getBook(res.bookId)?.copies.find((c) => c.status === 'held');
        if (!res || res.status !== 'ready' || !copy) return { ok: false, message: 'This reservation is not ready yet.' };
        return checkout(res.memberId, res.bookId, copy.barcode);
      },

      issue(memberId, barcode) {
        const member = getMember(memberId.trim());
        if (!member || member.role === 'librarian') return { ok: false, message: 'Enter a valid member library ID.' };
        const found = findCopy(barcode);
        if (!found) return { ok: false, message: 'No item matches that barcode.' };
        const copy = found.book.copies.find((c) => c.barcode === barcode.trim().toUpperCase())!;
        if (copy.status === 'out') return { ok: false, message: `${copy.label} is already on loan.` };
        if (copy.status === 'held') {
          const ready = state.reservations.find((r) => r.bookId === found.book.id && r.status === 'ready');
          if (ready && ready.memberId !== member.id) return { ok: false, message: `${copy.label} is on hold for another member.` };
        }
        return checkout(member.id, found.book.id, copy.barcode);
      },

      returnCopy(barcode) {
        const code = barcode.trim().toUpperCase();
        const loan = state.loans.find((l) => l.barcode === code);
        if (!loan) return { ok: false, message: 'That item is not on loan.' };
        const fine = fineFor(loan);
        const nextInLine = state.reservations
          .filter((r) => r.bookId === loan.bookId && r.status === 'waiting')
          .sort((a, b) => a.placedOn.localeCompare(b.placedOn))[0];

        setState((s) => ({
          ...s,
          books: setCopyStatus(s.books, code, nextInLine ? 'held' : 'in'),
          loans: s.loans.filter((l) => l.id !== loan.id),
          pastLoans: [
            { id: newId('pl'), bookId: loan.bookId, memberId: loan.memberId, borrowedOn: loan.borrowedOn, returnedOn: TODAY, fine, finePaid: fine === 0 },
            ...s.pastLoans,
          ],
          reservations: nextInLine
            ? s.reservations.map((r) => (r.id === nextInLine.id ? { ...r, status: 'ready', holdUntil: addDays(TODAY, 3) } : r))
            : s.reservations,
          transactions: [{ id: newId('tx'), memberId: loan.memberId, bookId: loan.bookId, action: 'Returned', time: nowTime() }, ...s.transactions],
          returnsToday: s.returnsToday + 1,
        }));

        const parts = ['Returned.'];
        if (fine > 0) parts.push(`Late fine: GH₵${fine.toFixed(2)}.`);
        if (nextInLine) parts.push(`Hold it for ${getMember(nextInLine.memberId)?.name}.`);
        return { ok: true, message: parts.join(' ') };
      },

      sendReminders() {
        const overdue = state.loans.filter((l) => loanStatus(l).daysLeft < 0);
        if (overdue.length === 0) return { ok: false, message: 'Nothing is overdue.' };
        return { ok: true, message: `Reminders sent to ${overdue.length} ${overdue.length === 1 ? 'member' : 'members'}.` };
      },
    };
  }, [state, user]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
