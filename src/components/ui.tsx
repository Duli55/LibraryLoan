import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import type { Book } from '../data/types';
import { useRouter } from '../lib/router';
import type { Tone } from '../lib/store';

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
  book: Book;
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

export function SearchBox() {
  const { navigate, query } = useRouter();
  const [value, setValue] = useState(query.get('q') ?? '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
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
