import { useState } from 'react';
import { Badge, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useAdminFines } from '../../lib/adminData';
import { formatCedis, formatDate } from '../../lib/dates';

export default function AdminFines() {
  const fines = useAdminFines();
  const notify = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  if (!fines.data) {
    return (
      <>
        <PageHeader title="Fines" subtitle="Late returns and payments" search={false} />
        {fines.error ? <ErrorState message={fines.error} onRetry={fines.reload} /> : <LoadingState label="Loading fines…" />}
      </>
    );
  }
  const data = fines.data;

  const markPaid = async (id: string) => {
    setBusy(id);
    notify(await fines.markPaid(id));
    setBusy(null);
  };

  return (
    <>
      <PageHeader title="Fines" subtitle={`Late returns cost ${formatCedis(data.dailyFine)} per day`} search={false} />

      <div className="stats">
        <StatCard label="Unpaid" value={formatCedis(data.totals.unpaid)} tone={data.unpaid.length ? 'danger' : 'success'} />
        <StatCard label="Building up (overdue now)" value={formatCedis(data.totals.accruing)} tone={data.overdue.length ? 'warning' : undefined} />
        <StatCard label="Collected" value={formatCedis(data.totals.collected)} />
      </div>

      <section className="card">
        <h2 className="card__title">Unpaid fines</h2>
        {data.unpaid.length === 0 ? (
          <p className="placeholder">Everyone has paid.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Title</th><th>Returned</th><th>Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.unpaid.map((p) => (
                  <tr key={p.id}>
                    <td>{p.member}</td>
                    <td>{p.title}</td>
                    <td>{p.returnedOn ? formatDate(p.returnedOn) : '—'}</td>
                    <td><Badge tone="danger">{formatCedis(p.amount)}</Badge></td>
                    <td className="tight">
                      <button type="button" className="btn btn--outline btn--sm" disabled={busy === p.id} onClick={() => markPaid(p.id)}>
                        {busy === p.id ? 'Saving…' : 'Mark paid'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card__title">Overdue now</h2>
        {data.overdue.length === 0 ? (
          <p className="placeholder">Nothing overdue.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Title</th><th>Due</th><th>Late</th><th>Fine so far</th></tr></thead>
              <tbody>
                {data.overdue.map((l) => (
                  <tr key={l.id}>
                    <td>{l.member}</td>
                    <td>{l.title}</td>
                    <td>{formatDate(l.dueDate)}</td>
                    <td><Badge tone="danger">{l.daysLate} {l.daysLate === 1 ? 'day' : 'days'}</Badge></td>
                    <td>{formatCedis(l.fine)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
