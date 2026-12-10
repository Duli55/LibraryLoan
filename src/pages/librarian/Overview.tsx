import { Badge, PageHeader, StatCard } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { ACTIVE_MEMBERS } from '../../data/mock';
import { formatLong } from '../../lib/dates';
import { Link } from '../../lib/router';
import { loanStatus, useStore } from '../../lib/store';

export function overdueLoans(store: ReturnType<typeof useStore>) {
  return store.loans
    .map((loan) => ({ loan, status: loanStatus(loan) }))
    .filter((x) => x.status.daysLeft < 0)
    .sort((a, b) => a.status.daysLeft - b.status.daysLeft);
}

export default function Overview() {
  const store = useStore();
  const notify = useToast();
  const overdue = overdueLoans(store);

  return (
    <>
      <PageHeader title="Overview" subtitle={`Main Library · ${formatLong(store.today)}`} />

      <div className="stats">
        <StatCard label="Loans today" value={store.loansToday} />
        <StatCard label="Returns today" value={store.returnsToday} />
        <StatCard label="Overdue items" value={overdue.length} tone={overdue.length ? 'danger' : 'success'} />
        <StatCard label="Active members" value={ACTIVE_MEMBERS.toLocaleString('en-GB')} />
      </div>

      <div className="grid-2-1">
        <section className="card">
          <h2 className="card__title">Recent transactions</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Title</th>
                  <th>Action</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {store.transactions.slice(0, 6).map((t) => (
                  <tr key={t.id}>
                    <td>{store.getMember(t.memberId)?.name}</td>
                    <td>{store.getBook(t.bookId)?.title}</td>
                    <td>
                      <Badge tone={t.action === 'Borrowed' ? 'success' : 'warning'}>{t.action}</Badge>
                    </td>
                    <td>{t.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <h2 className="card__title">Overdue</h2>
          {overdue.length === 0 ? (
            <p className="placeholder">Nothing overdue.</p>
          ) : (
            <table className="table" style={{ marginBottom: 12 }}>
              <tbody>
                {overdue.slice(0, 4).map(({ loan, status }) => (
                  <tr key={loan.id}>
                    <td className="title-cell">
                      {store.getMember(loan.memberId)?.name}
                      <span style={{ display: 'block' }}>{store.getBook(loan.bookId)?.title}</span>
                    </td>
                    <td className="tight">
                      <Badge tone="danger">
                        {-status.daysLeft} {status.daysLeft === -1 ? 'day' : 'days'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {overdue.length > 4 && (
            <p className="muted" style={{ marginBottom: 12 }}>
              <Link to="/staff/overdues" className="link">See all {overdue.length}</Link>
            </p>
          )}
          <button className="btn btn--outline btn--block" type="button" onClick={() => notify(store.sendReminders())}>
            Send reminders
          </button>
        </section>
      </div>
    </>
  );
}
