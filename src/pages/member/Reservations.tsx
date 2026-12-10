import { Badge, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { formatDate } from '../../lib/dates';
import { Link } from '../../lib/router';
import { useStore } from '../../lib/store';

export default function Reservations() {
  const store = useStore();
  const notify = useToast();
  const me = store.currentMember!;
  const mine = store.reservations.filter((r) => r.memberId === me.id);

  /** Position in the queue for a waiting reservation (1 = next). */
  const position = (bookId: string, placedOn: string) =>
    store.reservations.filter((r) => r.bookId === bookId && r.status === 'waiting' && r.placedOn <= placedOn).length;

  return (
    <>
      <PageHeader title="Reservations" subtitle="Books you’re waiting for or can collect" />

      <section className="card">
        <h2 className="card__title">Your reservations</h2>
        {mine.length === 0 ? (
          <p className="placeholder">
            No reservations. <Link to="/catalog" className="link">Find a book to reserve</Link>
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Placed</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {mine.map((r) => {
                  const book = store.getBook(r.bookId)!;
                  return (
                    <tr key={r.id}>
                      <td className="title-cell">
                        <Link to={`/books/${book.id}`}><strong>{book.title}</strong></Link>
                        <span>{book.authors}</span>
                      </td>
                      <td>{formatDate(r.placedOn)}</td>
                      <td>
                        {r.status === 'ready' ? (
                          <Badge tone="success">Ready · hold until {formatDate(r.holdUntil!)}</Badge>
                        ) : (
                          <Badge tone="neutral">Waiting · #{position(r.bookId, r.placedOn)} in queue</Badge>
                        )}
                      </td>
                      <td className="tight">
                        <div style={{ display: 'flex', gap: 8 }}>
                          {r.status === 'ready' && (
                            <button className="btn" type="button" onClick={() => notify(store.pickUp(r.id))}>
                              Check out
                            </button>
                          )}
                          <button className="btn btn--outline" type="button" onClick={() => notify(store.cancelReservation(r.id))}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
