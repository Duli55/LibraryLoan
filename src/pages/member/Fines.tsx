import { Badge, PageHeader, StatCard } from '../../components/ui';
import { formatCedis, formatDate } from '../../lib/dates';
import { fineFor, useStore } from '../../lib/store';

export default function Fines() {
  const store = useStore();
  const me = store.currentMember!;
  const charged = store.pastLoans.filter((p) => p.memberId === me.id && p.fine > 0);
  const accruing = store.loans.filter((l) => l.memberId === me.id && fineFor(l) > 0);
  const unpaid = charged.filter((p) => !p.finePaid).reduce((s, p) => s + p.fine, 0);
  const pending = accruing.reduce((s, l) => s + fineFor(l), 0);
  const paid = charged.filter((p) => p.finePaid).reduce((s, p) => s + p.fine, 0);

  return (
    <>
      <PageHeader title="Fines" subtitle={`Late returns are charged ${formatCedis(store.settings.dailyFine)} per day`} />

      <div className="stats">
        <StatCard label="Outstanding" value={formatCedis(unpaid + pending)} tone={unpaid + pending > 0 ? 'danger' : 'success'} />
        <StatCard label="Paid to date" value={formatCedis(paid)} />
      </div>

      {accruing.length > 0 && (
        <section className="card">
          <h2 className="card__title">Building up now</h2>
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {accruing.map((l) => (
                  <tr key={l.id}>
                    <td>{store.getBook(l.bookId)?.title}</td>
                    <td>Due {formatDate(l.dueDate)}</td>
                    <td>{formatCedis(fineFor(l))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="card__title">Fine history</h2>
        {charged.length === 0 ? (
          <p className="placeholder">You’ve never been fined. Nice.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Returned</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {charged.map((p) => (
                  <tr key={p.id}>
                    <td>{store.getBook(p.bookId)?.title}</td>
                    <td>{formatDate(p.returnedOn)}</td>
                    <td>{formatCedis(p.fine)}</td>
                    <td>
                      <Badge tone={p.finePaid ? 'success' : 'danger'}>{p.finePaid ? 'Paid' : 'Unpaid'}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted" style={{ marginTop: 12 }}>Pay fines at the library desk. Online payment is coming later.</p>
      </section>
    </>
  );
}
