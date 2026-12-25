import { LoansTable } from '../../components/LoansTable';
import { ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { formatCedis, formatDate } from '../../lib/dates';
import { useMemberData } from '../../lib/memberData';

export default function MyLoans() {
  const member = useMemberData();
  const header = <PageHeader title="My loans" subtitle="Track due dates and renew items" />;

  if (!member.data) {
    return <>{header}{member.error ? <ErrorState message={member.error} onRetry={member.reload} /> : <LoadingState label="Loading your loans…" />}</>;
  }

  const { loans, history, renewalsLeft } = member.data;
  const outstanding =
    history.filter((p) => !p.finePaid).reduce((sum, p) => sum + p.fine, 0) + loans.reduce((sum, l) => sum + l.fine, 0);

  return (
    <>
      {header}

      <div className="stats">
        <StatCard label="Active loans" value={loans.length} />
        <StatCard label="Renewals left" value={renewalsLeft} />
        <StatCard label="Outstanding fines" value={formatCedis(outstanding)} tone={outstanding > 0 ? 'danger' : 'success'} />
      </div>

      <section className="card">
        <h2 className="card__title">Active loans</h2>
        <LoansTable loans={loans} onRenew={member.renew} />
      </section>

      <section className="card">
        <h2 className="card__title">History</h2>
        {history.length === 0 ? (
          <p className="placeholder">No past loans yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Borrowed</th>
                  <th>Returned</th>
                  <th>Fine</th>
                </tr>
              </thead>
              <tbody>
                {history.map((p) => (
                  <tr key={p.id}>
                    <td>{p.book.title}</td>
                    <td>{formatDate(p.borrowedOn)}</td>
                    <td>{formatDate(p.returnedOn)}</td>
                    <td>{formatCedis(p.fine)}</td>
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
