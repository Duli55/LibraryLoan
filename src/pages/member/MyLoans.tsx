import { LoansTable } from '../../components/LoansTable';
import { PageHeader, StatCard } from '../../components/ui';
import { formatCedis, formatDate } from '../../lib/dates';
import { fineFor, useStore } from '../../lib/store';

export default function MyLoans() {
  const store = useStore();
  const me = store.currentMember!;
  const myLoans = store.loans.filter((l) => l.memberId === me.id);
  const history = store.pastLoans.filter((p) => p.memberId === me.id);
  const outstanding =
    history.filter((p) => !p.finePaid).reduce((sum, p) => sum + p.fine, 0) + myLoans.reduce((sum, l) => sum + fineFor(l), 0);

  return (
    <>
      <PageHeader title="My loans" subtitle="Track due dates and renew items" />

      <div className="stats">
        <StatCard label="Active loans" value={myLoans.length} />
        <StatCard label="Renewals left" value={me.renewalsLeft} />
        <StatCard label="Outstanding fines" value={formatCedis(outstanding)} tone={outstanding > 0 ? 'danger' : 'success'} />
      </div>

      <section className="card">
        <h2 className="card__title">Active loans</h2>
        <LoansTable loans={myLoans} />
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
                    <td>{store.getBook(p.bookId)?.title}</td>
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
