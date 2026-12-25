import { useCallback, useMemo } from 'react';
import type { Settings } from '../data/types';
import { api, errorMessage, USE_MOCK, type AdminBookRow } from './api';
import { availability, fineFor, isBorrower, loanStatus, useStore, type NewBook, type Result, type Tone } from './store';
import { useAsync } from './useAsync';

/**
 * Data for the admin pages, from the sample data (VITE_USE_MOCK=true) or from the admin API
 * (/api/admin, see backend/src/routes/admin.routes.ts).
 *
 * Every hook returns the same shape in both modes, so the pages don't care where data comes from:
 *   data    null while the first load is running
 *   error   message when the first load failed (show <ErrorState onRetry={reload} />)
 *   reload  load again
 * plus the page's actions, which resolve to { ok, message } for a toast.
 */

export interface Loaded<T> {
  data: T | null;
  error: string | null;
  reload: () => void;
}

/* ---------- shapes the pages use ---------- */

export interface OverviewView {
  borrowers: number;
  librarians: number;
  suspended: number;
  titles: number;
  copies: { total: number; in: number; out: number; held: number };
  activeLoans: number;
  overdue: number;
  unpaid: number;
  byCategory: [string, number][];
  settings: Settings;
  recent: { id: string; member: string; title: string; action: 'Borrowed' | 'Returned'; time: string }[];
}

export interface UserRow {
  id: string; // library ID
  name: string;
  email: string;
  role: 'student' | 'staff' | 'librarian' | 'admin';
  suspended: boolean;
  activeLoans: number;
  finesOwed: number;
}

export interface BookRow {
  id: string; // slug
  title: string;
  authors: string;
  category: string;
  shelf: string;
  copies: number;
  availability: { label: string; tone: Tone };
}

export interface FinesView {
  dailyFine: number;
  totals: { unpaid: number; accruing: number; collected: number };
  unpaid: { id: string; member: string; title: string; returnedOn: string; amount: number }[];
  overdue: { id: string; member: string; title: string; dueDate: string; daysLate: number; fine: number }[];
}

export interface ReportsView {
  topBooks: [string, number][];
  topMembers: [string, number][];
  byType: [string, number][];
  fines: { collected: number; unpaid: number; lateReturns: number };
}

/* ---------- small helpers ---------- */

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '');
const time = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const ROLE_GROUP: Record<string, string> = { student: 'Students', staff: 'University staff' };

/** Copy counts → the same label style the sample data uses. */
function availabilityFromCounts(c: AdminBookRow['copies']): { label: string; tone: Tone } {
  if (c.in > 0) return { label: `${c.in} of ${c.total} ${c.total === 1 ? 'copy' : 'copies'} available`, tone: 'success' };
  if (c.held > 0) return { label: 'Unavailable · on hold', tone: 'danger' };
  if (c.total === 0) return { label: 'No copies yet', tone: 'neutral' };
  return { label: 'All copies on loan', tone: 'warning' };
}

/** Live mode: load once, keep showing old data while reloading after an action. */
function useLive<T>(load: () => Promise<T>): Loaded<T> & { act: (fn: () => Promise<unknown>, ok: string) => Promise<Result> } {
  const { data, error, reload } = useAsync(load, []);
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
  return { data, error: data ? null : error, reload, act };
}

const noop = () => {};

/* ---------- overview ---------- */

function useMockOverview(): Loaded<OverviewView> {
  const store = useStore();
  const data = useMemo<OverviewView>(() => {
    const copies = store.books.flatMap((b) => b.copies);
    const byCategory = new Map<string, number>();
    for (const l of [...store.loans, ...store.pastLoans]) {
      const cat = store.getBook(l.bookId)?.category ?? 'Other';
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
    }
    return {
      borrowers: store.members.filter(isBorrower).length,
      librarians: store.members.filter((m) => m.role === 'librarian').length,
      suspended: store.members.filter((m) => isBorrower(m) && m.suspended).length,
      titles: store.books.length,
      copies: {
        total: copies.length,
        in: copies.filter((c) => c.status === 'in').length,
        out: copies.filter((c) => c.status === 'out').length,
        held: copies.filter((c) => c.status === 'held').length,
      },
      activeLoans: store.loans.length,
      overdue: store.loans.filter((l) => loanStatus(l).daysLeft < 0).length,
      unpaid: sum(store.pastLoans.filter((p) => !p.finePaid).map((p) => p.fine)) + sum(store.loans.map(fineFor)),
      byCategory: [...byCategory.entries()].sort((a, b) => b[1] - a[1]),
      settings: store.settings,
      recent: store.transactions.slice(0, 6).map((t) => ({
        id: t.id,
        member: store.getMember(t.memberId)?.name ?? 'Unknown',
        title: store.getBook(t.bookId)?.title ?? 'Unknown',
        action: t.action,
        time: t.time,
      })),
    };
  }, [store]);
  return { data, error: null, reload: noop };
}

function useLiveOverview(): Loaded<OverviewView> {
  const live = useLive(async (): Promise<OverviewView> => {
    const o = await api.admin.overview();
    return {
      borrowers: o.members.student + o.members.staff,
      librarians: o.members.librarian,
      suspended: o.suspended,
      titles: o.books,
      copies: o.copies,
      activeLoans: o.activeLoans,
      overdue: o.overdueLoans,
      unpaid: o.unpaidFines.total,
      byCategory: o.byCategory.map((c) => [c.category, c.loans]),
      settings: o.settings,
      recent: o.recent.map((t) => ({ ...t, time: time(t.at) })),
    };
  });
  return { data: live.data, error: live.error, reload: live.reload };
}

export const useAdminOverview = USE_MOCK ? useMockOverview : useLiveOverview;

/* ---------- users ---------- */

export interface UsersActions {
  setSuspended: (id: string, suspended: boolean) => Promise<Result>;
  /** password is only used with the real backend (the sample data has no passwords). */
  addLibrarian: (name: string, email: string, password: string) => Promise<Result>;
}

function useMockUsers(): Loaded<UserRow[]> & UsersActions {
  const store = useStore();
  const data = useMemo<UserRow[]>(
    () =>
      store.members.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        suspended: Boolean(m.suspended),
        activeLoans: store.loans.filter((l) => l.memberId === m.id).length,
        finesOwed:
          sum(store.loans.filter((l) => l.memberId === m.id).map(fineFor)) +
          sum(store.pastLoans.filter((p) => p.memberId === m.id && !p.finePaid).map((p) => p.fine)),
      })),
    [store],
  );
  return {
    data,
    error: null,
    reload: noop,
    setSuspended: async (id, suspended) => store.setSuspended(id, suspended),
    addLibrarian: async (name, email) => store.addStaff(name, email),
  };
}

function useLiveUsers(): Loaded<UserRow[]> & UsersActions {
  const live = useLive(async () =>
    (await api.admin.members()).map<UserRow>((m) => ({ ...m, id: m.memberId })),
  );
  return {
    data: live.data,
    error: live.error,
    reload: live.reload,
    setSuspended: (id, suspended) =>
      live.act(() => api.admin.setSuspended(id, suspended), suspended ? 'Account suspended.' : 'Account reactivated.'),
    addLibrarian: (name, email, password) =>
      live.act(() => api.admin.addLibrarian({ name: name.trim(), email: email.trim(), password }), `${name.trim()} added as a librarian.`),
  };
}

export const useAdminUsers = USE_MOCK ? useMockUsers : useLiveUsers;

/* ---------- books ---------- */

export interface BooksActions {
  addBook: (book: NewBook) => Promise<Result>;
  addCopies: (id: string, count: number) => Promise<Result>;
}

function useMockBooks(): Loaded<BookRow[]> & BooksActions {
  const store = useStore();
  const data = useMemo<BookRow[]>(
    () =>
      store.books.map((b) => ({
        id: b.id,
        title: b.title,
        authors: b.authors,
        category: b.category,
        shelf: b.shelf,
        copies: b.copies.length,
        availability: availability(b, store.reservations, store.loans),
      })),
    [store],
  );
  return {
    data,
    error: null,
    reload: noop,
    addBook: async (book) => store.addBook(book),
    addCopies: async (id, count) => store.addCopies(id, count),
  };
}

function useLiveBooks(): Loaded<BookRow[]> & BooksActions {
  const live = useLive(async () =>
    (await api.admin.books()).map<BookRow>((b) => ({
      id: b.slug,
      title: b.title,
      authors: b.authors,
      category: b.category,
      shelf: b.shelf ?? '',
      copies: b.copies.total,
      availability: availabilityFromCounts(b.copies),
    })),
  );
  return {
    data: live.data,
    error: live.error,
    reload: live.reload,
    addBook: (book) =>
      live.act(
        () => api.admin.addBook({ ...book, shelf: book.shelf.trim() || undefined }),
        `${book.title.trim()} added with ${book.copies} ${book.copies === 1 ? 'copy' : 'copies'}.`,
      ),
    addCopies: (id, count) => live.act(() => api.admin.addCopies(id, count), `${count} ${count === 1 ? 'copy' : 'copies'} added.`),
  };
}

export const useAdminBooks = USE_MOCK ? useMockBooks : useLiveBooks;

/* ---------- fines ---------- */

export interface FinesActions {
  markPaid: (id: string) => Promise<Result>;
}

function useMockFines(): Loaded<FinesView> & FinesActions {
  const store = useStore();
  const data = useMemo<FinesView>(() => {
    const charged = store.pastLoans.filter((p) => p.fine > 0);
    const unpaid = charged.filter((p) => !p.finePaid);
    const accruing = store.loans.filter((l) => fineFor(l) > 0);
    return {
      dailyFine: store.settings.dailyFine,
      totals: {
        unpaid: sum(unpaid.map((p) => p.fine)),
        accruing: sum(accruing.map(fineFor)),
        collected: sum(charged.filter((p) => p.finePaid).map((p) => p.fine)),
      },
      unpaid: unpaid.map((p) => ({
        id: p.id,
        member: store.getMember(p.memberId)?.name ?? 'Unknown',
        title: store.getBook(p.bookId)?.title ?? 'Unknown',
        returnedOn: p.returnedOn,
        amount: p.fine,
      })),
      overdue: accruing.map((l) => ({
        id: l.id,
        member: store.getMember(l.memberId)?.name ?? 'Unknown',
        title: store.getBook(l.bookId)?.title ?? 'Unknown',
        dueDate: l.dueDate,
        daysLate: -loanStatus(l).daysLeft,
        fine: fineFor(l),
      })),
    };
  }, [store]);
  return { data, error: null, reload: noop, markPaid: async (id) => store.markFinePaid(id) };
}

function useLiveFines(): Loaded<FinesView> & FinesActions {
  const live = useLive(async (): Promise<FinesView> => {
    const f = await api.admin.fines();
    return {
      ...f,
      unpaid: f.unpaid.map((r) => ({ ...r, returnedOn: day(r.returnedOn) })),
      overdue: f.overdue.map((r) => ({ ...r, dueDate: day(r.dueDate) })),
    };
  });
  return {
    data: live.data,
    error: live.error,
    reload: live.reload,
    markPaid: (id) => live.act(() => api.admin.markFinePaid(id), 'Fine marked as paid.'),
  };
}

export const useAdminFines = USE_MOCK ? useMockFines : useLiveFines;

/* ---------- reports ---------- */

function useMockReports(): Loaded<ReportsView> {
  const store = useStore();
  const data = useMemo<ReportsView>(() => {
    const all = [...store.loans, ...store.pastLoans];
    const count = (keyOf: (l: (typeof all)[number]) => string) => {
      const m = new Map<string, number>();
      for (const l of all) m.set(keyOf(l), (m.get(keyOf(l)) ?? 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1]);
    };
    const fines = store.pastLoans.filter((p) => p.fine > 0);
    return {
      topBooks: count((l) => store.getBook(l.bookId)?.title ?? 'Unknown').slice(0, 5),
      topMembers: count((l) => store.getMember(l.memberId)?.name ?? 'Unknown').slice(0, 5),
      byType: count((l) => (store.getMember(l.memberId)?.role === 'staff' ? 'University staff' : 'Students')),
      fines: {
        collected: sum(fines.filter((p) => p.finePaid).map((p) => p.fine)),
        unpaid: sum(fines.filter((p) => !p.finePaid).map((p) => p.fine)),
        lateReturns: fines.length,
      },
    };
  }, [store]);
  return { data, error: null, reload: noop };
}

function useLiveReports(): Loaded<ReportsView> {
  const live = useLive(async (): Promise<ReportsView> => {
    const r = await api.admin.reports();
    return {
      topBooks: r.topBooks.map((b) => [b.title, b.loans]),
      topMembers: r.topMembers.map((m) => [m.name, m.loans]),
      byType: r.byMemberType.map((t) => [ROLE_GROUP[t.role] ?? t.role, t.loans]),
      fines: r.fines,
    };
  });
  return { data: live.data, error: live.error, reload: live.reload };
}

export const useAdminReports = USE_MOCK ? useMockReports : useLiveReports;

/* ---------- settings ---------- */

export interface SettingsActions {
  save: (next: Settings) => Promise<Result>;
}

function useMockSettings(): Loaded<Settings> & SettingsActions {
  const store = useStore();
  return { data: store.settings, error: null, reload: noop, save: async (next) => store.updateSettings(next) };
}

function useLiveSettings(): Loaded<Settings> & SettingsActions {
  const live = useLive(() => api.admin.settings());
  return {
    data: live.data,
    error: live.error,
    reload: live.reload,
    save: (next) => live.act(() => api.admin.updateSettings(next), 'Settings saved.'),
  };
}

export const useAdminSettings = USE_MOCK ? useMockSettings : useLiveSettings;
