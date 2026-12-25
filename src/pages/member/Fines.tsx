import { Badge, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { formatCedis, formatDate } from '../../lib/dates';
import { useMemberData } from '../../lib/memberData';

export default function Fines() {
  const member = useMemberData();

  if (!member.data) {
    return (
      <>
        <PageHeader title="Fines" />
        {member.error ? <ErrorState message={member.error} onRetry={member.reload} /> : <LoadingState label="Loading your fines…" />}
      </>
    );
  }

  const { loans, history, dailyFine } = member.data;
  const charged = history.filter((p) => p.fine > 0);
  const accruing = loans.filter((l) => l.fine > 0);
  const unpaid = charged.filter((p) => !p.finePaid).reduce((s, p) => s + p.fine, 0);
  const pending = accruing.reduce((s, l) => s + l.fine, 0);
  const paid = charged.filter((p) => p.finePaid).reduce((s, p) => s + p.fine, 0);

  return (
    <>
      <PageHeader title="Fines" subtitle={`Late returns are charged ${formatCedis(dailyFine)} per day`} />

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
                    <td>{l.book.title}</td>
                    <td>Due {formatDate(l.dueDate)}</td>
                    <td>{formatCedis(l.fine)}</td>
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
                    <td>{p.book.title}</td>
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
