import { useState } from 'react';
import { Badge, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { formatCedis, formatDate } from '../../lib/dates';
import { Link } from '../../lib/router';
import { availability, fineFor, useStore } from '../../lib/store';
import { overdueLoans } from './Overview';

/** Simpler librarian pages that are not in the Figma file yet. */

export function StaffCatalog() {
  const store = useStore();
  return (
    <>
      <PageHeader title="Catalog" subtitle={`${store.books.length} titles · ${store.books.reduce((n, b) => n + b.copies.length, 0)} copies`} />
      <section className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Shelf</th>
                <th>Copies</th>
                <th>Availability</th>
              </tr>
            </thead>
            <tbody>
              {store.books.map((b) => {
                const a = availability(b, store.reservations, store.loans);
                return (
                  <tr key={b.id}>
                    <td className="title-cell">
                      <Link to={`/books/${b.id}`}><strong>{b.title}</strong></Link>
                      <span>{b.authors}</span>
                    </td>
                    <td>{b.shelf}</td>
                    <td>{b.copies.map((c) => c.barcode).join(', ')}</td>
                    <td><Badge tone={a.tone}>{a.label}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function StaffMembers() {
  const store = useStore();
  const [q, setQ] = useState('');
  const list = store.members
    .filter((m) => m.role !== 'librarian')
    .filter((m) => `${m.name} ${m.id} ${m.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Members" subtitle="Students and staff who can borrow" search={false} />
      <section className="card">
        <label className="field" style={{ maxWidth: 360, marginBottom: 12 }}>
          <span className="field__label">Find a member</span>
          <input className="input" placeholder="Name, ID or email" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Library ID</th>
                <th>Type</th>
                <th>Active loans</th>
                <th>Fines owed</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => {
                const loans = store.loans.filter((l) => l.memberId === m.id);
                const owed =
                  loans.reduce((s, l) => s + fineFor(l), 0) +
                  store.pastLoans.filter((p) => p.memberId === m.id && !p.finePaid).reduce((s, p) => s + p.fine, 0);
                return (
                  <tr key={m.id}>
                    <td className="title-cell"><strong>{m.name}</strong><span>{m.email}</span></td>
                    <td>{m.id}</td>
                    <td>{m.role === 'staff' ? 'Staff' : 'Student'}</td>
                    <td>{loans.length}</td>
                    <td>{owed > 0 ? <Badge tone="danger">{formatCedis(owed)}</Badge> : formatCedis(0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function StaffOverdues() {
  const store = useStore();
  const notify = useToast();
  const overdue = overdueLoans(store);
  return (
    <>
      <PageHeader title="Overdues" subtitle={`${overdue.length} ${overdue.length === 1 ? 'item' : 'items'} past due`} />
      <section className="card">
        {overdue.length === 0 ? (
          <p className="placeholder">Nothing overdue.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Title</th>
                  <th>Barcode</th>
                  <th>Due</th>
                  <th>Late</th>
                  <th>Fine so far</th>
                </tr>
              </thead>
              <tbody>
                {overdue.map(({ loan, status }) => (
                  <tr key={loan.id}>
                    <td>{store.getMember(loan.memberId)?.name}</td>
                    <td>{store.getBook(loan.bookId)?.title}</td>
                    <td>{loan.barcode}</td>
                    <td>{formatDate(loan.dueDate)}</td>
                    <td><Badge tone="danger">{-status.daysLeft} days</Badge></td>
                    <td>{formatCedis(fineFor(loan))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button className="btn btn--outline" type="button" style={{ marginTop: 16 }} onClick={() => notify(store.sendReminders())}>
          Send reminders
        </button>
      </section>
    </>
  );
}

export function StaffReports() {
  return (
    <>
      <PageHeader title="Reports" subtitle="Borrowing trends and exports" />
      <section className="card">
        <p className="placeholder">Not designed yet. Add the Reports screen to the Figma file, then build it here.</p>
      </section>
    </>
  );
}
