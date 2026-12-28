import { useState } from 'react';
import { Badge, BookCover, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useBook } from '../../lib/catalogData';
import { formatShort } from '../../lib/dates';
import { Link } from '../../lib/router';
import { useStore, type Result } from '../../lib/store';

export default function BookDetails({ id }: { id: string }) {
  const store = useStore();
  const notify = useToast();
  const { book, notFound, error, reload, borrow, reserve } = useBook(id);
  const [busy, setBusy] = useState<'borrow' | 'reserve' | null>(null);

  if (!book && !notFound) {
    return (
      <>
        <PageHeader title="Book details" />
        {error ? <ErrorState message={error} onRetry={reload} /> : <LoadingState label="Loading the book…" />}
      </>
    );
  }

  if (!book) {
    return (
      <>
        <PageHeader title="Book not found" />
        <p className="muted">
          We couldn’t find that book. <Link to="/catalog" className="link">Back to the catalog</Link>
        </p>
      </>
    );
  }

  const avail = book.avail;
  const act = async (kind: 'borrow' | 'reserve', action: typeof borrow) => {
    setBusy(kind);
    notify((await action(book)) as Result);
    setBusy(null);
  };
  const role = store.currentMember?.role;
  const isLibrarian = role === 'librarian' || role === 'admin'; // staff view: no Borrow/Reserve buttons

  return (
    <>
      <PageHeader
        title="Book details"
        subtitle={
          <span className="breadcrumb">
            <Link to={role === 'admin' ? '/admin/books' : isLibrarian ? '/staff/catalog' : '/catalog'}>Catalog</Link> / {book.category} / {book.title}
          </span>
        }
      />

      <div className="details">
        <BookCover book={book} className="cover--large" />

        <div className="details__info">
          <Badge tone={avail.available > 0 ? 'success' : avail.tone}>{avail.available > 0 ? 'Available' : 'Unavailable'}</Badge>
          <h1>{book.title}</h1>
          <p className="muted">by {book.authors}</p>

          <div className="card">
            <table className="table table--kv">
              <tbody>
                <tr><td>Category</td><td>{book.category}</td></tr>
                <tr><td>Format</td><td>{book.format}</td></tr>
                <tr><td>Loan period</td><td>{book.loanPeriodDays} days</td></tr>
                <tr><td>Location</td><td>{book.branch}, shelf {book.shelf}</td></tr>
              </tbody>
            </table>
          </div>

          {!isLibrarian && (
            <div className="actions">
              <button className="btn" type="button" disabled={avail.available === 0 || busy !== null} onClick={() => act('borrow', borrow)}>
                {busy === 'borrow' ? 'Borrowing…' : 'Borrow this book'}
              </button>
              <button className="btn btn--outline" type="button" disabled={busy !== null} onClick={() => act('reserve', reserve)}>
                {busy === 'reserve' ? 'Reserving…' : 'Reserve'}
              </button>
            </div>
          )}
        </div>

        <section className="card copies">
          <h2 className="card__title">Copies</h2>
          <table className="table">
            <tbody>
              {book.copies.map((copy) => {
                const due = book.dueDates[copy.barcode];
                return (
                  <tr key={copy.barcode}>
                    <td>{copy.label}</td>
                    <td>
                      {copy.status === 'in' && <Badge tone="success">In</Badge>}
                      {copy.status === 'held' && <Badge tone="danger">On hold</Badge>}
                      {copy.status === 'out' && <Badge tone="warning">{due ? `Due ${formatShort(due)}` : 'On loan'}</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
