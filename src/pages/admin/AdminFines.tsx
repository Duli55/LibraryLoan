import { Badge, PageHeader, StatCard } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { formatCedis, formatDate } from '../../lib/dates';
import { fineFor, loanStatus, useStore } from '../../lib/store';

export default function AdminFines() {
  const store = useStore();
  const notify = useToast();
  const charged = store.pastLoans.filter((p) => p.fine > 0);
  const unpaid = charged.filter((p) => !p.finePaid);
  const accruing = store.loans.filter((l) => fineFor(l) > 0);
  const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader title="Fines" subtitle={`Late returns cost ${formatCedis(store.settings.dailyFine)} per day`} search={false} />

      <div className="stats">
        <StatCard label="Unpaid" value={formatCedis(sum(unpaid.map((p) => p.fine)))} tone={unpaid.length ? 'danger' : 'success'} />
        <StatCard label="Building up (overdue now)" value={formatCedis(sum(accruing.map(fineFor)))} tone={accruing.length ? 'warning' : undefined} />
        <StatCard label="Collected" value={formatCedis(sum(charged.filter((p) => p.finePaid).map((p) => p.fine)))} />
      </div>

      <section className="card">
        <h2 className="card__title">Unpaid fines</h2>
        {unpaid.length === 0 ? (
          <p className="placeholder">Everyone has paid.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Title</th><th>Returned</th><th>Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {unpaid.map((p) => (
                  <tr key={p.id}>
                    <td>{store.getMember(p.memberId)?.name}</td>
                    <td>{store.getBook(p.bookId)?.title}</td>
                    <td>{formatDate(p.returnedOn)}</td>
                    <td><Badge tone="danger">{formatCedis(p.fine)}</Badge></td>
                    <td className="tight">
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => notify(store.markFinePaid(p.id))}>Mark paid</button>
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
        {accruing.length === 0 ? (
          <p className="placeholder">Nothing overdue.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Title</th><th>Due</th><th>Late</th><th>Fine so far</th></tr></thead>
              <tbody>
                {accruing.map((l) => (
                  <tr key={l.id}>
                    <td>{store.getMember(l.memberId)?.name}</td>
                    <td>{store.getBook(l.bookId)?.title}</td>
                    <td>{formatDate(l.dueDate)}</td>
                    <td><Badge tone="danger">{-loanStatus(l).daysLeft} days</Badge></td>
                    <td>{formatCedis(fineFor(l))}</td>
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
