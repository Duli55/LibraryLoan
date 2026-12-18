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
const DEV_USER_KEY = 'libraloan.devUser';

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

/** Real login token (from Abbey's POST /auth/login once it exists). */
export const tokenStore = {
  get(): string | null {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string | null) {
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable: this tab only */
    }
  },
};

/**
 * TEMPORARY: NK's backend reads x-dev-user-id / x-dev-role headers until Abbey's JWT login is merged.
 * `id` must be the member's MongoDB _id from the seeded database.
 */
export interface DevUser {
  id: string;
  role: 'student' | 'staff' | 'librarian' | 'admin';
}

export const devUserStore = {
  get(): DevUser | null {
    try {
      const raw = sessionStorage.getItem(DEV_USER_KEY);
      return raw ? (JSON.parse(raw) as DevUser) : null;
    } catch {
      return null;
    }
  },
  set(user: DevUser | null) {
    try {
      if (user) sessionStorage.setItem(DEV_USER_KEY, JSON.stringify(user));
      else sessionStorage.removeItem(DEV_USER_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

function authHeaders(): Record<string, string> {
  const token = tokenStore.get();
  if (token) return { Authorization: `Bearer ${token}` };
  const dev = devUserStore.get();
  if (dev) return { 'x-dev-user-id': dev.id, 'x-dev-role': dev.role };
  return {};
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
    if (res.status === 401) tokenStore.set(null);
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
    /** Abbey (not built yet): returns a token and the signed-in member. */
    login: (idOrEmail: string, password: string) =>
      request<{ token: string; member: unknown }>('POST', '/auth/login', { body: { idOrEmail, password } }),
    /** Abbey (not built yet) */
    me: () => request<unknown>('GET', '/auth/me'),
  },

  books: {
    /** NK (not built yet) */
    list: (query: { q?: string; category?: string; available?: boolean; format?: string } = {}) =>
      request<unknown[]>('GET', '/books', { query }),
    /** NK (not built yet) */
    get: (idOrSlug: string) => request<unknown>('GET', `/books/${encodeURIComponent(idOrSlug)}`),
  },

  loans: {
    /** My active loans (librarians get all active loans). */
    mine: () => request<unknown[]>('GET', '/loans'),
    borrow: (bookId: string) => request<unknown>('POST', '/loans/borrow', { body: { bookId } }),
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
};
