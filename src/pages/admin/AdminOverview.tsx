import { Badge, PageHeader, StatCard } from '../../components/ui';
import { formatCedis, formatLong } from '../../lib/dates';
import { Link } from '../../lib/router';
import { fineFor, isBorrower, loanStatus, useStore } from '../../lib/store';

/** Admin home: the whole library at a glance (librarians only see the desk). */
export default function AdminOverview() {
  const store = useStore();
  const borrowers = store.members.filter(isBorrower);
  const librarians = store.members.filter((m) => m.role === 'librarian');
  const suspended = borrowers.filter((m) => m.suspended);
  const copies = store.books.flatMap((b) => b.copies);
  const overdue = store.loans.filter((l) => loanStatus(l).daysLeft < 0);
  const unpaid =
    store.pastLoans.filter((p) => !p.finePaid).reduce((s, p) => s + p.fine, 0) + store.loans.reduce((s, l) => s + fineFor(l), 0);

  // Loans (current + past) per category
  const byCategory = new Map<string, number>();
  for (const l of [...store.loans, ...store.pastLoans]) {
    const cat = store.getBook(l.bookId)?.category ?? 'Other';
    byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
  }
  const catRows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...catRows.map(([, n]) => n));

  const status = {
    in: copies.filter((c) => c.status === 'in').length,
    out: copies.filter((c) => c.status === 'out').length,
    held: copies.filter((c) => c.status === 'held').length,
  };
  const pct = (n: number) => `${(n / Math.max(1, copies.length)) * 100}%`;

  return (
    <>
      <PageHeader title="Admin overview" subtitle={`Main Library · ${formatLong(store.today)}`} search={false} />

      {(overdue.length > 0 || suspended.length > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {overdue.length > 0 && (
            <div className="alert alert--danger">
              {overdue.length} {overdue.length === 1 ? 'loan is' : 'loans are'} overdue. <Link to="/admin/fines" className="link">View fines</Link>
            </div>
          )}
          {suspended.length > 0 && (
            <div className="alert">
              {suspended.length} suspended {suspended.length === 1 ? 'account' : 'accounts'}. <Link to="/admin/users" className="link">Manage users</Link>
            </div>
          )}
        </div>
      )}

      <div className="stats stats--3">
        <StatCard label="Members" value={borrowers.length} />
        <StatCard label="Librarians" value={librarians.length} />
        <StatCard label="Titles · copies" value={`${store.books.length} · ${copies.length}`} />
        <StatCard label="Active loans" value={store.loans.length} />
        <StatCard label="Overdue" value={overdue.length} tone={overdue.length ? 'danger' : 'success'} />
        <StatCard label="Unpaid fines" value={formatCedis(unpaid)} tone={unpaid ? 'danger' : 'success'} />
      </div>

      <div className="admin-grid">
        <section className="card">
          <h2 className="card__title">Loans by category</h2>
          <div className="bars">
            {catRows.map(([cat, n]) => (
              <div className="bar__row" key={cat}>
                <span>{cat}</span>
                <div className="bar__track"><div className="bar__fill" style={{ width: `${(n / maxCat) * 100}%` }} /></div>
                <span className="bar__num">{n}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="card__title">Copies right now</h2>
          <div className="ratio" role="img" aria-label={`${status.in} on shelf, ${status.out} on loan, ${status.held} on hold`}>
            <span style={{ width: pct(status.in), background: '#16a34a' }} />
            <span style={{ width: pct(status.out), background: '#f59e0b' }} />
            <span style={{ width: pct(status.held), background: '#be123c' }} />
          </div>
          <div className="legend">
            <span><i style={{ background: '#16a34a' }} />On shelf {status.in}</span>
            <span><i style={{ background: '#f59e0b' }} />On loan {status.out}</span>
            <span><i style={{ background: '#be123c' }} />On hold {status.held}</span>
          </div>
          <h2 className="card__title" style={{ marginTop: 22 }}>Library rules</h2>
          <table className="table table--kv">
            <tbody>
              <tr><td>Max loans per member</td><td>{store.settings.maxLoans}</td></tr>
              <tr><td>Loan period</td><td>{store.settings.loanPeriodDays} days</td></tr>
              <tr><td>Late fine</td><td>{formatCedis(store.settings.dailyFine)} per day</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: 12 }}><Link to="/admin/settings" className="link">Change settings</Link></p>
        </section>
      </div>

      <section className="card">
        <h2 className="card__title">Recent activity</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Member</th><th>Title</th><th>Action</th><th>Time</th></tr>
            </thead>
            <tbody>
              {store.transactions.slice(0, 6).map((t) => (
                <tr key={t.id}>
                  <td>{store.getMember(t.memberId)?.name}</td>
                  <td>{store.getBook(t.bookId)?.title}</td>
                  <td><Badge tone={t.action === 'Borrowed' ? 'success' : 'warning'}>{t.action}</Badge></td>
                  <td>{t.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
