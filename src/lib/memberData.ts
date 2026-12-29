import { useCallback, useMemo } from 'react';
import type { Book } from '../data/types';
import { api, errorMessage, USE_MOCK, type ApiBookLite } from './api';
import { daysBetween, toIso } from './dates';
import { fineFor, loanStatus, useStore, type Result, type Tone } from './store';
import { useAsync } from './useAsync';

/**
 * Data for the member pages (Dashboard, My Loans, Reservations, Fines), from the sample data
 * (VITE_USE_MOCK=true) or from the backend (GET /api/me/summary, plus NK's renew and cancel routes).
 * Same idea as adminData.ts: one hook, same shape in both modes, so the pages don't care.
 */

export interface BookLite {
  id: string; // slug, used in /books/:id links
  title: string;
  authors: string;
  coverColor: string;
}

export interface LoanRow {
  id: string;
  book: BookLite;
  borrowedOn: string; // YYYY-MM-DD
  dueDate: string;
  status: { label: string; tone: Tone; daysLeft: number };
  fine: number; // building up while overdue
}

export interface HistoryRow {
  id: string;
  book: BookLite;
  borrowedOn: string;
  returnedOn: string;
  fine: number;
  finePaid: boolean;
}

export interface ReservationRow {
  id: string;
  book: BookLite;
  placedOn: string;
  status: 'waiting' | 'ready';
  holdUntil: string | null;
  position: number; // 1 = next in line (waiting only)
}

export interface MemberView {
  today: string;
  renewalsLeft: number;
  dailyFine: number;
  loans: LoanRow[];
  history: HistoryRow[];
  reservations: ReservationRow[];
  recommended: Book[];
}

export interface MemberData {
  data: MemberView | null; // null while the first load runs
  error: string | null; // first load failed
  reload: () => void;
  renew: (loanId: string) => Promise<Result>;
  cancel: (reservationId: string) => Promise<Result>;
  /** Only with sample data: with the real backend, books are collected at the desk. */
  pickUp: ((reservationId: string) => Promise<Result>) | null;
}

/* ---------- helpers ---------- */

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '');
const UNKNOWN: BookLite = { id: '', title: 'Unknown book', authors: '', coverColor: '#64748b' };
const lite = (b: ApiBookLite | null): BookLite =>
  b ? { id: b.slug, title: b.title, authors: b.authors, coverColor: b.coverColor } : UNKNOWN;

/** Same labels as loanStatus() in store.tsx, for any "today". */
function statusFor(today: string, dueDate: string): LoanRow['status'] {
  const daysLeft = daysBetween(today, dueDate);
  if (daysLeft < 0) {
    const n = -daysLeft;
    return { label: `Overdue ${n} ${n === 1 ? 'day' : 'days'}`, tone: 'danger', daysLeft };
  }
  if (daysLeft === 0) return { label: 'Due today', tone: 'warning', daysLeft };
  if (daysLeft <= 7) return { label: `Due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`, tone: 'warning', daysLeft };
  return { label: 'On time', tone: 'success', daysLeft };
}

/* ---------- sample data ---------- */

function useMockMember(): MemberData {
  const store = useStore();
  const me = store.currentMember;

  const data = useMemo<MemberView | null>(() => {
    if (!me) return null;
    const bookLite = (id: string): BookLite => {
      const b = store.getBook(id);
      return b ? { id: b.id, title: b.title, authors: b.authors, coverColor: b.coverColor } : UNKNOWN;
    };
    const myLoans = store.loans.filter((l) => l.memberId === me.id);
    const myReservations = store.reservations.filter((r) => r.memberId === me.id);
    return {
      today: store.today,
      renewalsLeft: me.renewalsLeft,
      dailyFine: store.settings.dailyFine,
      loans: myLoans.map((l) => ({
        id: l.id,
        book: bookLite(l.bookId),
        borrowedOn: l.borrowedOn,
        dueDate: l.dueDate,
        status: loanStatus(l),
        fine: fineFor(l),
      })),
      history: store.pastLoans
        .filter((p) => p.memberId === me.id)
        .map((p) => ({ id: p.id, book: bookLite(p.bookId), borrowedOn: p.borrowedOn, returnedOn: p.returnedOn, fine: p.fine, finePaid: p.finePaid })),
      reservations: myReservations.map((r) => ({
        id: r.id,
        book: bookLite(r.bookId),
        placedOn: r.placedOn,
        status: r.status,
        holdUntil: r.holdUntil ?? null,
        position: store.reservations.filter((x) => x.bookId === r.bookId && x.status === 'waiting' && x.placedOn <= r.placedOn).length,
      })),
      recommended: store.books.filter((b) => !myLoans.some((l) => l.bookId === b.id)).slice(0, 4),
    };
  }, [store, me]);

  return {
    data,
    error: null,
    reload: () => {},
    renew: async (id) => store.renew(id),
    cancel: async (id) => store.cancelReservation(id),
    pickUp: async (id) => store.pickUp(id),
  };
}

/* ---------- real backend ---------- */

function useLiveMember(): MemberData {
  const { data, error, reload } = useAsync(async (): Promise<MemberView> => {
    // Books are only for the "Recommended" shelf, so a failure there doesn't stop the page.
    const [s, books] = await Promise.all([api.me.summary(), api.books.list().catch(() => [])]);
    const today = toIso(new Date());
    const borrowed = new Set(s.loans.map((l) => l.book?.slug));
    return {
      today,
      renewalsLeft: s.renewalsLeft,
      dailyFine: s.dailyFine,
      loans: s.loans.map((l) => {
        const dueDate = day(l.dueDate);
        const status = statusFor(today, dueDate);
        return {
          id: l.id,
          book: lite(l.book),
          borrowedOn: day(l.borrowedOn),
          dueDate,
          status,
          fine: status.daysLeft < 0 ? -status.daysLeft * s.dailyFine : 0,
        };
      }),
      history: s.history.map((h) => ({
        id: h.id,
        book: lite(h.book),
        borrowedOn: day(h.borrowedOn),
        returnedOn: day(h.returnedOn),
        fine: h.fine,
        finePaid: h.finePaid,
      })),
      reservations: s.reservations.map((r) => ({
        id: r.id,
        book: lite(r.book),
        placedOn: day(r.placedOn),
        status: r.status,
        holdUntil: r.holdUntil ? day(r.holdUntil) : null,
        position: r.position,
      })),
      recommended: books
        .filter((b) => !borrowed.has(b.slug))
        .slice(0, 4)
        .map((b) => ({
          id: b.slug,
          title: b.title,
          authors: b.authors,
          category: b.category,
          format: b.format,
          shelf: b.shelf ?? '',
          branch: b.branch ?? 'Main Library',
          loanPeriodDays: b.loanPeriodDays,
          coverColor: b.coverColor ?? '#0f4c5c',
          copies: b.copies,
        })),
    };
  }, []);

  /** Run an action, reload the data, and turn the result into a toast message. */
  const act = useCallback(
    async (fn: () => Promise<unknown>, ok: string): Promise<Result> => {
      try {
        await fn();
        reload();
        return { ok: true, message: ok };
      } catch (err) {
        return { ok: false, message: errorMessage(err) };
      }
    },
    [reload],
  );

  return {
    data,
    // Keep showing the last data while it reloads after an action; only show the error when there's nothing.
    error: data ? null : error,
    reload,
    renew: (id) => act(() => api.loans.renew(id), 'Renewed. Check the new due date.'),
    cancel: (id) => act(() => api.reservations.cancel(id), 'Reservation cancelled.'),
    pickUp: null,
  };
}

export const useMemberData = USE_MOCK ? useMockMember : useLiveMember;
