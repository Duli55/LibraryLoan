import { useState } from 'react';
import { Badge, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { formatDate } from '../../lib/dates';
import { useMemberData } from '../../lib/memberData';
import { Link } from '../../lib/router';
import type { Result } from '../../lib/store';

export default function Reservations() {
  const member = useMemberData();
  const notify = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const header = <PageHeader title="Reservations" subtitle="Books you’re waiting for or can collect" />;

  if (!member.data) {
    return <>{header}{member.error ? <ErrorState message={member.error} onRetry={member.reload} /> : <LoadingState label="Loading your reservations…" />}</>;
  }
  const mine = member.data.reservations;

  const run = async (key: string, action: () => Promise<Result>) => {
    setBusy(key);
    notify(await action());
    setBusy(null);
  };

  return (
    <>
      {header}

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
                {mine.map((r) => (
                  <tr key={r.id}>
                    <td className="title-cell">
                      <Link to={`/books/${r.book.id}`}><strong>{r.book.title}</strong></Link>
                      <span>{r.book.authors}</span>
                    </td>
                    <td>{formatDate(r.placedOn)}</td>
                    <td>
                      {r.status === 'ready' ? (
                        <Badge tone="success">Ready{r.holdUntil ? ` · hold until ${formatDate(r.holdUntil)}` : ''}</Badge>
                      ) : (
                        <Badge tone="neutral">Waiting · #{r.position} in queue</Badge>
                      )}
                    </td>
                    <td className="tight">
                      <div style={{ display: 'flex', gap: 8 }}>
                        {r.status === 'ready' && member.pickUp && (
                          <button className="btn" type="button" disabled={busy !== null} onClick={() => run(`pick-${r.id}`, () => member.pickUp!(r.id))}>
                            {busy === `pick-${r.id}` ? 'Checking out…' : 'Check out'}
                          </button>
                        )}
                        <button className="btn btn--outline" type="button" disabled={busy !== null} onClick={() => run(`cancel-${r.id}`, () => member.cancel(r.id))}>
                          {busy === `cancel-${r.id}` ? 'Cancelling…' : 'Cancel'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!member.pickUp && mine.some((r) => r.status === 'ready') && (
          <p className="muted" style={{ marginTop: 12 }}>Books marked Ready can be collected at the library desk.</p>
        )}
      </section>
    </>
  );
}
