import { useCallback, useMemo } from 'react';
import type { Book } from '../data/types';
import { api, errorMessage, USE_MOCK, type ApiBook } from './api';
import { formatShort } from './dates';
import { availability, useStore, type Result, type Tone } from './store';
import { useAsync } from './useAsync';

/**
 * Books for the Catalog and Book details pages, from the sample data (VITE_USE_MOCK=true)
 * or from NK's GET /books routes. Borrow and Reserve use POST /loans/borrow and POST /reservations.
 * Same idea as memberData.ts: one shape in both modes, so the pages don't care.
 */

export interface CatalogBook extends Book {
  avail: { total: number; available: number; holds: number; label: string; tone: Tone };
  /** Sample data only: due date of each copy that's out. */
  dueDates: Record<string, string>;
}

interface Actions {
  borrow: (book: CatalogBook) => Promise<Result>;
  reserve: (book: CatalogBook) => Promise<Result>;
}

export interface CatalogData extends Actions {
  books: CatalogBook[] | null; // null while the first load runs
  error: string | null;
  reload: () => void;
}

export interface BookData extends Actions {
  book: CatalogBook | null; // null while loading or when not found
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

/* ---------- converting NK's books ---------- */

/** Database ids for Borrow/Reserve, by slug. Kept outside React so both pages can use them. */
const mongoIds = new Map<string, string>();

function fromApi(b: ApiBook): CatalogBook {
  mongoIds.set(b.slug, b._id);
  const a = b.availability;
  let label: string;
  let tone: Tone;
  if (a.available > 0) {
    label = `${a.available} of ${a.total} ${a.total === 1 ? 'copy' : 'copies'} available`;
    tone = 'success';
  } else if (a.held > 0) {
    label = `Unavailable · ${a.holds} ${a.holds === 1 ? 'hold' : 'holds'}`;
    tone = 'danger';
  } else if (a.total === 0) {
    label = 'No copies yet';
    tone = 'neutral';
  } else {
    label = a.nextDueDate ? `All copies on loan · back ${formatShort(a.nextDueDate.slice(0, 10))}` : 'All copies on loan';
    tone = 'warning';
  }
  return {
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
    avail: { total: a.total, available: a.available, holds: a.holds, label, tone },
    dueDates: {},
  };
}

/** Live Borrow/Reserve: call the API, reload, and turn the result into a toast. */
function useLiveActions(reload: () => void): Actions {
  const run = useCallback(
    async (fn: () => Promise<string>): Promise<Result> => {
      try {
        const message = await fn();
        reload();
        return { ok: true, message };
      } catch (err) {
        return { ok: false, message: errorMessage(err) };
      }
    },
    [reload],
  );
  const idOf = (book: CatalogBook) => {
    const id = mongoIds.get(book.id);
    if (!id) throw new Error('Reload the page and try again.');
    return id;
  };
  return {
    borrow: (book) =>
      run(async () => {
        const { dueDate } = await api.loans.borrow(idOf(book));
        return `Borrowed ${book.title}. Due ${formatShort(String(dueDate).slice(0, 10))}.`;
      }),
    reserve: (book) =>
      run(async () => {
        await api.reservations.create(idOf(book));
        return `Reserved ${book.title}. We'll hold it for you when a copy comes back.`;
      }),
  };
}

/* ---------- sample data ---------- */

function useMockBooks(): CatalogBook[] {
  const store = useStore();
  return useMemo(
    () =>
      store.books.map((b) => ({
        ...b,
        avail: availability(b, store.reservations, store.loans),
        dueDates: Object.fromEntries(store.loans.filter((l) => l.bookId === b.id).map((l) => [l.barcode, l.dueDate])),
      })),
    [store],
  );
}

function useMockActions(): Actions {
  const store = useStore();
  return {
    borrow: async (book) => store.borrow(book.id),
    reserve: async (book) => store.reserve(book.id),
  };
}

function useMockCatalog(): CatalogData {
  return { books: useMockBooks(), error: null, reload: () => {}, ...useMockActions() };
}

function useMockBook(slug: string): BookData {
  const books = useMockBooks();
  const book = books.find((b) => b.id === slug) ?? null;
  return { book, notFound: !book, error: null, reload: () => {}, ...useMockActions() };
}

/* ---------- real backend ---------- */

function useLiveCatalog(): CatalogData {
  const { data, error, reload } = useAsync(async () => (await api.books.list()).map(fromApi), []);
  return { books: data, error: data ? null : error, reload, ...useLiveActions(reload) };
}

function useLiveBook(slug: string): BookData {
  // Wrapped in { found } so "still loading" (null) and "no such book" ({ found: null }) differ.
  const { data, error, reload } = useAsync(async () => {
    try {
      return { slug, found: fromApi(await api.books.get(slug)) };
    } catch (err) {
      if ((err as { status?: number }).status === 404) return { slug, found: null };
      throw err;
    }
  }, [slug]);
  const current = data && data.slug === slug ? data : null; // ignore the previous book while a new one loads
  return {
    book: current?.found ?? null,
    notFound: current !== null && current.found === null,
    error: current ? null : error,
    reload,
    ...useLiveActions(reload),
  };
}

export const useCatalog = USE_MOCK ? useMockCatalog : useLiveCatalog;
export const useBook = USE_MOCK ? useMockBook : useLiveBook;
