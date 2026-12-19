import { Badge, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { useAdminOverview } from '../../lib/adminData';
import { USE_MOCK } from '../../lib/api';
import { formatCedis, formatLong, toIso } from '../../lib/dates';
import { Link } from '../../lib/router';
import { useStore } from '../../lib/store';

/** Admin home: the whole library at a glance (librarians only see the desk). */
export default function AdminOverview() {
  const { today } = useStore();
  const { data, error, reload } = useAdminOverview();
  const header = <PageHeader title="Admin overview" subtitle={`Main Library · ${formatLong(USE_MOCK ? today : toIso(new Date()))}`} search={false} />;

  if (!data) return <>{header}{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingState label="Loading the library overview…" />}</>;

  const maxCat = Math.max(1, ...data.byCategory.map(([, n]) => n));
  const pct = (n: number) => `${(n / Math.max(1, data.copies.total)) * 100}%`;

  return (
    <>
      {header}

      {(data.overdue > 0 || data.suspended > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.overdue > 0 && (
            <div className="alert alert--danger">
              {data.overdue} {data.overdue === 1 ? 'loan is' : 'loans are'} overdue. <Link to="/admin/fines" className="link">View fines</Link>
            </div>
          )}
          {data.suspended > 0 && (
            <div className="alert">
              {data.suspended} suspended {data.suspended === 1 ? 'account' : 'accounts'}. <Link to="/admin/users" className="link">Manage users</Link>
            </div>
          )}
        </div>
      )}

      <div className="stats stats--3">
        <StatCard label="Members" value={data.borrowers} />
        <StatCard label="Librarians" value={data.librarians} />
        <StatCard label="Titles · copies" value={`${data.titles} · ${data.copies.total}`} />
        <StatCard label="Active loans" value={data.activeLoans} />
        <StatCard label="Overdue" value={data.overdue} tone={data.overdue ? 'danger' : 'success'} />
        <StatCard label="Unpaid fines" value={formatCedis(data.unpaid)} tone={data.unpaid ? 'danger' : 'success'} />
      </div>

      <div className="admin-grid">
        <section className="card">
          <h2 className="card__title">Loans by category</h2>
          {data.byCategory.length === 0 ? (
            <p className="placeholder">No loans yet.</p>
          ) : (
            <div className="bars">
              {data.byCategory.map(([cat, n]) => (
                <div className="bar__row" key={cat}>
                  <span>{cat}</span>
                  <div className="bar__track"><div className="bar__fill" style={{ width: `${(n / maxCat) * 100}%` }} /></div>
                  <span className="bar__num">{n}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="card__title">Copies right now</h2>
          <div className="ratio" role="img" aria-label={`${data.copies.in} on shelf, ${data.copies.out} on loan, ${data.copies.held} on hold`}>
            <span style={{ width: pct(data.copies.in), background: '#16a34a' }} />
            <span style={{ width: pct(data.copies.out), background: '#f59e0b' }} />
            <span style={{ width: pct(data.copies.held), background: '#be123c' }} />
          </div>
          <div className="legend">
            <span><i style={{ background: '#16a34a' }} />On shelf {data.copies.in}</span>
            <span><i style={{ background: '#f59e0b' }} />On loan {data.copies.out}</span>
            <span><i style={{ background: '#be123c' }} />On hold {data.copies.held}</span>
          </div>
          <h2 className="card__title" style={{ marginTop: 22 }}>Library rules</h2>
          <table className="table table--kv">
            <tbody>
              <tr><td>Max loans per member</td><td>{data.settings.maxLoans}</td></tr>
              <tr><td>Loan period</td><td>{data.settings.loanPeriodDays} days</td></tr>
              <tr><td>Late fine</td><td>{formatCedis(data.settings.dailyFine)} per day</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: 12 }}><Link to="/admin/settings" className="link">Change settings</Link></p>
        </section>
      </div>

      <section className="card">
        <h2 className="card__title">Recent activity</h2>
        {data.recent.length === 0 ? (
          <p className="placeholder">No activity yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Member</th><th>Title</th><th>Action</th><th>Time</th></tr>
              </thead>
              <tbody>
                {data.recent.map((t) => (
                  <tr key={t.id}>
                    <td>{t.member}</td>
                    <td>{t.title}</td>
                    <td><Badge tone={t.action === 'Borrowed' ? 'success' : 'warning'}>{t.action}</Badge></td>
                    <td>{t.time}</td>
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
