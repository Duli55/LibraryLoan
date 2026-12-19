import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './api';

/**
 * Load data for a page and track its loading and error state.
 *
 *   const books = useAsync(() => api.books.list({ q }), [q]);
 *   if (books.loading) return <LoadingState />;
 *   if (books.error) return <ErrorState message={books.error} onRetry={books.reload} />;
 *   books.data.map(...)
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let cancelled = false; // ignore answers that arrive after the page changed
    setLoading(true);
    setError(null);
    loadRef
      .current()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}

/**
 * Run an action from a button (borrow, renew, return…) and track whether it's still running,
 * so the button can be disabled and show "Saving…" instead of being clicked twice.
 *
 *   const borrow = useAction(() => api.loans.borrow(book.id));
 *   <button disabled={borrow.pending} onClick={() => borrow.run().then(notify)}>…</button>
 *
 * run() never throws: it resolves to { ok, message } so it can go straight into a toast.
 */
export function useAction<T>(action: () => Promise<T>, successMessage = 'Done.') {
  const [pending, setPending] = useState(false);
  const run = useCallback(async () => {
    setPending(true);
    try {
      await action();
      return { ok: true as const, message: successMessage };
    } catch (err) {
      return { ok: false as const, message: errorMessage(err) };
    } finally {
      setPending(false);
    }
  }, [action, successMessage]);
  return { pending, run };
}
