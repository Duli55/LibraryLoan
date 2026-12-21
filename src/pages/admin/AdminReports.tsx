import { ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useAdminReports } from '../../lib/adminData';
import { formatCedis } from '../../lib/dates';

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  if (rows.length === 0) return <p className="placeholder">No loans yet.</p>;
  return (
    <div className="bars">
      {rows.map(([label, n]) => (
        <div className="bar__row" key={label}>
          <span>{label}</span>
          <div className="bar__track"><div className="bar__fill" style={{ width: `${(n / max) * 100}%` }} /></div>
          <span className="bar__num">{n}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminReports() {
  const reports = useAdminReports();
  const header = <PageHeader title="Reports" subtitle="Borrowing across all loans, current and past" search={false} />;
  if (!reports.data) {
    return <>{header}{reports.error ? <ErrorState message={reports.error} onRetry={reports.reload} /> : <LoadingState label="Loading reports…" />}</>;
  }
  const { topBooks, topMembers, byType, fines } = reports.data;

  return (
    <>
      {header}
      <div className="admin-grid">
        <section className="card">
          <h2 className="card__title">Most borrowed books</h2>
          <Bars rows={topBooks} />
        </section>
        <section className="card">
          <h2 className="card__title">Most active borrowers</h2>
          <Bars rows={topMembers} />
        </section>
        <section className="card">
          <h2 className="card__title">Loans by member type</h2>
          <Bars rows={byType} />
        </section>
        <section className="card">
          <h2 className="card__title">Fines</h2>
          <table className="table table--kv">
            <tbody>
              <tr><td>Collected</td><td>{formatCedis(fines.collected)}</td></tr>
              <tr><td>Still unpaid</td><td>{formatCedis(fines.unpaid)}</td></tr>
              <tr><td>Late returns</td><td>{fines.lateReturns}</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
