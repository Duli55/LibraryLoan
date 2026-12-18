import { PageHeader } from '../../components/ui';
import { formatCedis } from '../../lib/dates';
import { useStore } from '../../lib/store';

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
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
  const store = useStore();
  const all = [...store.loans, ...store.pastLoans];

  const count = (keyOf: (l: (typeof all)[number]) => string) => {
    const m = new Map<string, number>();
    for (const l of all) m.set(keyOf(l), (m.get(keyOf(l)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  const topBooks = count((l) => store.getBook(l.bookId)?.title ?? 'Unknown').slice(0, 5);
  const byType = count((l) => (store.getMember(l.memberId)?.role === 'staff' ? 'University staff' : 'Students'));
  const topMembers = count((l) => store.getMember(l.memberId)?.name ?? 'Unknown').slice(0, 5);
  const fines = store.pastLoans.filter((p) => p.fine > 0);
  const paid = fines.filter((p) => p.finePaid).reduce((s, p) => s + p.fine, 0);
  const unpaid = fines.filter((p) => !p.finePaid).reduce((s, p) => s + p.fine, 0);

  return (
    <>
      <PageHeader title="Reports" subtitle="Borrowing across all loans, current and past" search={false} />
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
              <tr><td>Collected</td><td>{formatCedis(paid)}</td></tr>
              <tr><td>Still unpaid</td><td>{formatCedis(unpaid)}</td></tr>
              <tr><td>Late returns</td><td>{fines.length}</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
