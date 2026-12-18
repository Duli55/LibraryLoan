import { useEffect, useState } from 'react';
import { api, API_URL, USE_MOCK } from '../lib/api';

type Status = 'mock' | 'checking' | 'online' | 'offline';

/**
 * Small indicator in the sidebar: shows whether the app uses sample data or the real backend,
 * and whether the backend can be reached. Checks again every 30 seconds.
 */
export function ApiStatus() {
  const [status, setStatus] = useState<Status>(USE_MOCK ? 'mock' : 'checking');

  useEffect(() => {
    if (USE_MOCK) return;
    let alive = true;
    const check = () =>
      api.health().then((ok) => {
        if (alive) setStatus(ok ? 'online' : 'offline');
      });
    check();
    const timer = setInterval(check, 30_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const label = { mock: 'Sample data', checking: 'Connecting…', online: 'Live · connected', offline: 'Server offline' }[status];
  return (
    <span className={`api-status api-status--${status}`} title={USE_MOCK ? 'Using src/data/mock.ts' : API_URL}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}
