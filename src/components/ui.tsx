import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import type { Book } from '../data/types';
import { useRouter } from '../lib/router';
import { useStore, type Tone } from '../lib/store';

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function StatCard({ label, value, tone }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="card stat">
      <span className="muted">{label}</span>
      <span className={`stat__value${tone && tone !== 'neutral' ? ` tone-${tone}` : ''}`}>{value}</span>
    </div>
  );
}

/** Placeholder cover: a coloured block with the title, as in the Figma design. */
export function BookCover({
  book,
  className = '',
  showTitle = true,
  style,
}: {
  book: Pick<Book, 'title' | 'coverColor'>;
  className?: string;
  showTitle?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div className={`cover ${className}`} style={{ background: book.coverColor, ...style }} aria-hidden="true">
      {showTitle && book.title}
    </div>
  );
}

const CATALOG_PATH = { student: '/catalog', staff: '/catalog', librarian: '/staff/catalog', admin: '/admin/books' } as const;

export function SearchBox() {
  const { navigate, query } = useRouter();
  const { currentMember } = useStore();
  const catalog = CATALOG_PATH[currentMember?.role ?? 'student'];
  const q = query.get('q') ?? '';
  const [value, setValue] = useState(q);

  useEffect(() => {
    setValue(q);
  }, [q]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `${catalog}?q=${encodeURIComponent(q)}` : catalog);
  };

  return (
    <form className="search" role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor="global-search">Search the catalog</label>
      <input
        id="global-search"
        className="input"
        type="search"
        placeholder="Search title, author or ISBN"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </form>
  );
}

export function PageHeader({ title, subtitle, search = true }: { title: string; subtitle?: ReactNode; search?: boolean }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {search && <SearchBox />}
    </header>
  );
}

export function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/* ---------- loading & error states (use with useAsync / useAction from lib/useAsync.ts) ---------- */

export function Spinner({ size = 20 }: { size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

/** Shown while a page or card is waiting for the server. */
export function LoadingState({ label = 'Loading…', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="state__row">
        <Spinner />
        <span className="muted">{label}</span>
      </div>
      <div className="skeletons" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} className="skeleton" style={{ width: `${90 - i * 12}%` }} />
        ))}
      </div>
    </div>
  );
}

/** Shown when loading failed. The message comes from the server or a friendly default in lib/api.ts. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <strong>Couldn’t load this</strong>
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn--outline btn--sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** Shown when a list loaded fine but has nothing in it. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="placeholder">{children}</p>;
}
