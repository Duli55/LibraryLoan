import { useState, type FormEvent } from 'react';
import { Badge, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import type { Member } from '../../data/types';
import { formatCedis } from '../../lib/dates';
import { fineFor, isBorrower, useStore } from '../../lib/store';

type Tab = 'members' | 'staff';
const ROLE = { student: 'Student', staff: 'Staff', librarian: 'Librarian', admin: 'Admin' };

export default function AdminUsers() {
  const store = useStore();
  const notify = useToast();
  const [tab, setTab] = useState<Tab>('members');
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const list = store.members
    .filter((m) => (tab === 'members' ? isBorrower(m) : !isBorrower(m)))
    .filter((m) => `${m.name} ${m.id} ${m.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  const owed = (m: Member) =>
    store.loans.filter((l) => l.memberId === m.id).reduce((s, l) => s + fineFor(l), 0) +
    store.pastLoans.filter((p) => p.memberId === m.id && !p.finePaid).reduce((s, p) => s + p.fine, 0);

  const addLibrarian = (e: FormEvent) => {
    e.preventDefault();
    const result = store.addStaff(name, email);
    notify(result);
    if (result.ok) {
      setName('');
      setEmail('');
    }
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Members who borrow, and staff who run the library" search={false} />

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'members'} className={`tab${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>
          Members ({store.members.filter(isBorrower).length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'staff'} className={`tab${tab === 'staff' ? ' active' : ''}`} onClick={() => setTab('staff')}>
          Staff ({store.members.filter((m) => !isBorrower(m)).length})
        </button>
      </div>

      <section className="card">
        <label className="field" style={{ maxWidth: 360, marginBottom: 12 }}>
          <span className="field__label">Search</span>
          <input className="input" placeholder="Name, ID or email" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>ID</th>
                <th>Role</th>
                {tab === 'members' && <th>Loans</th>}
                {tab === 'members' && <th>Fines owed</th>}
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => {
                const o = owed(m);
                return (
                  <tr key={m.id}>
                    <td className="title-cell"><strong>{m.name}</strong><span>{m.email}</span></td>
                    <td>{m.id}</td>
                    <td>{ROLE[m.role]}</td>
                    {tab === 'members' && <td>{store.loans.filter((l) => l.memberId === m.id).length}</td>}
                    {tab === 'members' && <td>{o > 0 ? <Badge tone="danger">{formatCedis(o)}</Badge> : formatCedis(0)}</td>}
                    <td>{m.suspended ? <Badge tone="danger">Suspended</Badge> : <Badge tone="success">Active</Badge>}</td>
                    <td className="tight">
                      {m.role !== 'admin' && (
                        <button
                          type="button"
                          className={`btn btn--sm ${m.suspended ? 'btn--outline' : 'btn--danger'}`}
                          onClick={() => notify(store.setSuspended(m.id, !m.suspended))}
                        >
                          {m.suspended ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {tab === 'staff' && (
        <section className="card">
          <h2 className="card__title">Add a librarian</h2>
          <form className="form-grid" onSubmit={addLibrarian}>
            <label className="field">
              <span className="field__label">Full name</span>
              <input className="input" placeholder="e.g. Esi Ankrah" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">UG email</span>
              <input className="input" type="email" placeholder="name@ug.edu.gh" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn" type="submit">Add librarian</button>
          </form>
        </section>
      )}
    </>
  );
}
