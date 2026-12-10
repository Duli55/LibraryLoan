import { useState } from 'react';
import { Badge, BookCover, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { CATEGORIES, FORMATS } from '../../data/mock';
import { Link, useRouter } from '../../lib/router';
import { availability, useStore } from '../../lib/store';

type Availability = 'all' | 'available' | 'unavailable';

export default function Catalog() {
  const store = useStore();
  const notify = useToast();
  const { query } = useRouter();
  const q = (query.get('q') ?? '').trim().toLowerCase();

  // Draft values in the form; applied ones drive the results (matches the "Apply filters" button).
  const [draft, setDraft] = useState({ category: 'all', availability: 'all' as Availability, format: 'all' });
  const [applied, setApplied] = useState(draft);

  const results = store.books
    .map((book) => ({ book, avail: availability(book, store.reservations, store.loans) }))
    .filter(({ book, avail }) => {
      if (q && ![book.title, book.authors, book.shelf, ...book.copies.map((c) => c.barcode)].some((s) => s.toLowerCase().includes(q)))
        return false;
      if (applied.category !== 'all' && book.category !== applied.category) return false;
      if (applied.format !== 'all' && book.format !== applied.format) return false;
      if (applied.availability === 'available' && avail.available === 0) return false;
      if (applied.availability === 'unavailable' && avail.available > 0) return false;
      return true;
    });

  return (
    <>
      <PageHeader title="Search catalog" subtitle="Browse and borrow from the library collection" />

      <div className="catalog">
        <form
          className="card filters"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(draft);
          }}
        >
          <h2 className="card__title">Filters</h2>
          <label className="field">
            <span className="field__label">Category</span>
            <select className="input" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Availability</span>
            <select
              className="input"
              value={draft.availability}
              onChange={(e) => setDraft({ ...draft, availability: e.target.value as Availability })}
            >
              <option value="all">All items</option>
              <option value="available">Available now</option>
              <option value="unavailable">On loan or held</option>
            </select>
          </label>
          <label className="field">
            <span className="field__label">Format</span>
            <select className="input" value={draft.format} onChange={(e) => setDraft({ ...draft, format: e.target.value })}>
              <option value="all">All formats</option>
              {FORMATS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <button className="btn btn--block" type="submit">
            Apply filters
          </button>
        </form>

        <section className="results" aria-live="polite">
          <p className="muted">
            {results.length} {results.length === 1 ? 'result' : 'results'}
            {q && (
              <>
                {' '}for “{query.get('q')}” · <Link to="/catalog" className="link">Clear search</Link>
              </>
            )}
          </p>

          {results.length === 0 && (
            <div className="card empty muted">No books match. Try a different search or filter.</div>
          )}

          {results.map(({ book, avail }) => (
            <article className="card result" key={book.id}>
              <BookCover book={book} />
              <div className="result__body">
                <h2>
                  <Link to={`/books/${book.id}`}>{book.title}</Link>
                </h2>
                <p className="muted" style={{ paddingBottom: 6 }}>
                  {book.authors}
                </p>
                <p className="muted">
                  Shelf {book.shelf} · {book.branch}
                </p>
              </div>
              <div className="result__actions">
                <Badge tone={avail.tone}>{avail.label}</Badge>
                {avail.available > 0 ? (
                  <button className="btn" type="button" onClick={() => notify(store.borrow(book.id))}>
                    Borrow
                  </button>
                ) : (
                  <button className="btn" type="button" onClick={() => notify(store.reserve(book.id))}>
                    Reserve
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
