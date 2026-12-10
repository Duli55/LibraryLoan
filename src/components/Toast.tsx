import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Result } from '../lib/store';

interface ToastItem {
  id: number;
  message: string;
  error: boolean;
}

const ToastContext = createContext<(result: Result) => void>(() => {});

let nextId = 0;

/** Shows the outcome of an action, e.g. notify(store.renew(id)). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const notify = useCallback((result: Result) => {
    const id = ++nextId;
    setItems((list) => [...list, { id, message: result.message, error: !result.ok }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast${t.error ? ' toast--error' : ''}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
