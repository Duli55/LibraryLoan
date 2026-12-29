/**
 * API client: the one place the frontend talks to the backend.
 *
 * Every backend response looks like { data: ... } on success or { error: "message" } on failure
 * (see backend/src/app.ts). request() unwraps `data` and turns failures into an ApiError, so pages
 * only deal with the result or a readable message.
 *
 * Settings come from the .env file (copy .env.example to .env):
 *   VITE_API_URL   where the backend runs, e.g. http://localhost:4000/api
 *   VITE_USE_MOCK  "true" keeps using the sample data in src/data/mock.ts (default until the API is ready)
 */

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api').replace(/\/$/, '');
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

const TIMEOUT_MS = 15_000;
const TOKEN_KEY = 'libraloan.token';

/* ---------- errors ---------- */

export class ApiError extends Error {
  /** HTTP status code, or 0 when the server couldn't be reached. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Turn any thrown value into a message that's safe to show the user. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Please try again.';
}

const FRIENDLY: Record<number, string> = {
  0: 'Can’t reach the server. Check your internet connection and that the backend is running.',
  401: 'Your session has ended. Please sign in again.',
  403: 'You don’t have permission to do that.',
  404: 'That item couldn’t be found.',
  408: 'The server took too long to answer. Please try again.',
  500: 'The server had a problem. Please try again in a moment.',
};

/* ---------- sign-in details sent with each request ---------- */

/**
 * Login token from Abbey's POST /auth/login. It is sent as "Authorization: Bearer <token>".
 * "Remember me" keeps it in localStorage (survives closing the browser); otherwise sessionStorage (this tab only).
 */
export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string | null, remember = false) {
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: requests just go without a token */
    }
  },
};

/** Fired when the server says the login is no longer valid, so the app can return to the sign-in page. */
export const SIGNED_OUT_EVENT = 'libraloan:signed-out';

function authHeaders(): Record<string, string> {
  const token = tokenStore.get();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/* ---------- shapes the backend sends ---------- */

/** A member as Abbey's auth routes return it (passwords are never sent). */
export interface ApiMember {
  id: string; // MongoDB _id
  memberId: string; // library ID, e.g. "10987654"
  name: string;
  email: string;
  role: 'student' | 'staff' | 'librarian' | 'admin';
  renewalsLeft: number;
}

export interface AuthResult {
  token: string;
  member: ApiMember;
}

/* ---------- books (NK's GET /books routes) ---------- */

export interface ApiBook {
  _id: string; // what POST /loans/borrow and POST /reservations need as bookId
  slug: string;
  title: string;
  authors: string;
  category: string;
  format: 'Print book' | 'E-book';
  shelf?: string;
  branch?: string;
  loanPeriodDays: number;
  coverColor?: string;
  copies: { barcode: string; label: string; status: 'in' | 'out' | 'held' }[];
  availability: { total: number; available: number; held: number; onLoan: number; holds: number; nextDueDate?: string | null };
}

/* ---------- the signed-in member (Emmanuel's GET /api/me/summary) ---------- */

export interface ApiBookLite {
  slug: string;
  title: string;
  authors: string;
  coverColor: string;
}

export interface MeSummary {
  renewalsLeft: number;
  dailyFine: number;
  loans: { id: string; book: ApiBookLite | null; barcode: string; borrowedOn: string; dueDate: string }[];
  history: { id: string; book: ApiBookLite | null; borrowedOn: string; returnedOn: string; fine: number; finePaid: boolean }[];
  reservations: {
    id: string;
    book: ApiBookLite | null;
    placedOn: string;
    status: 'waiting' | 'ready';
    holdUntil: string | null;
    position: number;
  }[];
}

/* ---------- admin (Emmanuel's /api/admin routes, admin login only) ---------- */

export interface AdminMemberRow {
  id: string;
  memberId: string;
  name: string;
  email: string;
  role: ApiMember['role'];
  renewalsLeft: number;
  suspended: boolean;
  activeLoans: number;
  finesOwed: number;
}

export interface AdminBookRow {
  id: string;
  slug: string;
  title: string;
  authors: string;
  category: string;
  format: 'Print book' | 'E-book';
  shelf?: string;
  copies: { total: number; in: number; out: number; held: number };
}

export interface LibrarySettings {
  maxLoans: number;
  loanPeriodDays: number;
  dailyFine: number;
  renewalsPerSemester: number;
  holdDays: number;
}

export interface AdminOverviewData {
  members: Record<'student' | 'staff' | 'librarian' | 'admin', number>;
  suspended: number;
  books: number;
  copies: { total: number; in: number; out: number; held: number };
  activeLoans: number;
  overdueLoans: number;
  unpaidFines: { count: number; total: number };
  byCategory: { category: string; loans: number }[];
  settings: LibrarySettings;
  recent: { id: string; member: string; title: string; action: 'Borrowed' | 'Returned'; at: string }[];
}

export interface AdminFinesData {
  dailyFine: number;
  totals: { unpaid: number; accruing: number; collected: number };
  unpaid: { id: string; member: string; title: string; returnedOn: string | null; amount: number }[];
  overdue: { id: string; member: string; title: string; dueDate: string; daysLate: number; fine: number }[];
}

export interface AdminReportsData {
  borrowed: number;
  returned: number;
  byCategory: { category: string; loans: number }[];
  topBooks: { slug: string; title: string; loans: number }[];
  topMembers: { memberId: string; name: string; loans: number }[];
  byMemberType: { role: string; loans: number }[];
  fines: { collected: number; unpaid: number; lateReturns: number };
}

/* ---------- core request ---------- */

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Query = Record<string, string | number | boolean | undefined>;

export async function request<T>(method: Method, path: string, options: { body?: unknown; query?: Query } = {}): Promise<T> {
  const url = new URL(`${API_URL}${path}`);
  for (const [k, v] of Object.entries(options.query ?? {})) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders(),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === 'AbortError';
    throw new ApiError(timedOut ? 408 : 0, FRIENDLY[timedOut ? 408 : 0]);
  } finally {
    clearTimeout(timer);
  }

  // Read the body once; it may be empty or not JSON (e.g. a proxy error page).
  const text = await res.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && tokenStore.get()) {
      tokenStore.set(null);
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    }
    const serverMessage =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : '';
    // Prefer the backend's own message (e.g. "Member already has 5 loans."), else a friendly default.
    const fallback = FRIENDLY[res.status] ?? FRIENDLY[res.status >= 500 ? 500 : 0];
    throw new ApiError(res.status, serverMessage || fallback);
  }

  if (payload && typeof payload === 'object' && 'data' in payload) return (payload as { data: T }).data;
  return payload as T;
}

/* ---------- endpoints ----------
 * Paths match NK's routes on branch nanakwame/loans-api (mounted under /api).
 * Marked "not built yet" = agreed shape, waiting for the backend.
 */

export const api = {
  /** GET /health (outside /api). Used for the connection indicator. */
  async health(): Promise<boolean> {
    try {
      const base = API_URL.replace(/\/api$/, '');
      const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(5000) });
      return res.ok;
    } catch {
      return false;
    }
  },

  auth: {
    /** Abbey: staff=true for "Staff sign in" (librarians only), false for members. */
    login: (idOrEmail: string, password: string, staff: boolean) =>
      request<AuthResult>('POST', '/auth/login', { body: { idOrEmail, password, staff } }),
    /** Abbey: new student account. */
    register: (body: { memberId: string; name: string; email: string; password: string }) =>
      request<AuthResult>('POST', '/auth/register', { body }),
    /** Abbey: the member the current token belongs to. */
    me: () => request<ApiMember>('GET', '/auth/me'),
  },

  books: {
    /** NK's GET /books: all books with copy counts. q searches title, authors and slug. */
    list: (query: { q?: string; category?: string; format?: string } = {}) =>
      request<ApiBook[]>('GET', '/books', { query }),
    /** NK's GET /books/:slug: one book, with the next due date when all copies are out. */
    get: (slug: string) => request<ApiBook>('GET', `/books/${encodeURIComponent(slug)}`),
  },

  me: {
    /** Everything the member pages need: loans, history, fines, reservations. */
    summary: () => request<MeSummary>('GET', '/me/summary'),
  },

  loans: {
    /** My active loans (librarians get all active loans). */
    mine: () => request<unknown[]>('GET', '/loans'),
    borrow: (bookId: string) => request<{ dueDate: string }>('POST', '/loans/borrow', { body: { bookId } }),
    renew: (loanId: string) => request<unknown>('POST', `/loans/${encodeURIComponent(loanId)}/renew`),
  },

  reservations: {
    mine: () => request<unknown[]>('GET', '/reservations/me'),
    create: (bookId: string) => request<unknown>('POST', '/reservations', { body: { bookId } }),
    cancel: (id: string) => request<unknown>('POST', `/reservations/${encodeURIComponent(id)}/cancel`),
    /** Librarian only. */
    pickUp: (id: string) => request<unknown>('POST', `/reservations/${encodeURIComponent(id)}/pickup`),
  },

  desk: {
    /** Librarian only. memberId is the library ID (e.g. 10987654). */
    issue: (memberId: string, barcode: string) => request<unknown>('POST', '/desk/issue', { body: { memberId, barcode } }),
    returnCopy: (barcode: string) => request<unknown>('POST', '/desk/return', { body: { barcode } }),
    overdue: () => request<unknown[]>('GET', '/desk/overdue'),
  },

  feedback: {
    /** Anyone can send feedback; signed-in members are linked automatically. */
    send: (body: { type?: 'feedback' | 'bug' | 'question'; subject?: string; message: string; rating?: number }) =>
      request<unknown>('POST', '/feedback', { body }),
    /** Librarian inbox. */
    list: (status?: 'new' | 'read' | 'resolved') => request<unknown[]>('GET', '/feedback', { query: { status } }),
  },

  admin: {
    overview: () => request<AdminOverviewData>('GET', '/admin/overview'),
    members: (query: { role?: string; q?: string } = {}) => request<AdminMemberRow[]>('GET', '/admin/members', { query }),
    /** memberId is the library ID, e.g. 10987654. */
    setSuspended: (memberId: string, suspended: boolean) =>
      request<AdminMemberRow>('PATCH', `/admin/members/${encodeURIComponent(memberId)}/suspension`, { body: { suspended } }),
    addLibrarian: (body: { name: string; email: string; password: string; memberId?: string }) =>
      request<AdminMemberRow>('POST', '/admin/staff', { body }),
    books: () => request<AdminBookRow[]>('GET', '/admin/books'),
    addBook: (body: { title: string; authors: string; category: string; format: string; shelf?: string; copies: number }) =>
      request<{ slug: string; title: string }>('POST', '/admin/books', { body }),
    addCopies: (slug: string, count: number) =>
      request<unknown>('POST', `/admin/books/${encodeURIComponent(slug)}/copies`, { body: { count } }),
    fines: () => request<AdminFinesData>('GET', '/admin/fines/summary'),
    markFinePaid: (loanId: string) => request<unknown>('POST', `/admin/fines/${encodeURIComponent(loanId)}/paid`),
    reports: (days?: number) => request<AdminReportsData>('GET', '/admin/reports', { query: { days } }),
    settings: () => request<LibrarySettings>('GET', '/admin/settings'),
    updateSettings: (body: LibrarySettings) => request<LibrarySettings>('PUT', '/admin/settings', { body }),
  },
};
