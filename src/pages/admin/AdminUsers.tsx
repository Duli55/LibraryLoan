import { useState, type FormEvent } from 'react';
import { Badge, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useAdminUsers, type UserRow } from '../../lib/adminData';
import { USE_MOCK } from '../../lib/api';
import { formatCedis } from '../../lib/dates';

type Tab = 'members' | 'staff';
const ROLE = { student: 'Student', staff: 'Staff', librarian: 'Librarian', admin: 'Admin' };
const borrows = (m: UserRow) => m.role === 'student' || m.role === 'staff';

export default function AdminUsers() {
  const users = useAdminUsers();
  const notify = useToast();
  const [tab, setTab] = useState<Tab>('members');
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null); // id of the row (or "add") being saved

  const header = <PageHeader title="Users" subtitle="Members who borrow, and staff who run the library" search={false} />;
  if (!users.data) return <>{header}{users.error ? <ErrorState message={users.error} onRetry={users.reload} /> : <LoadingState label="Loading users…" />}</>;

  const all = users.data;
  const list = all
    .filter((m) => (tab === 'members' ? borrows(m) : !borrows(m)))
    .filter((m) => `${m.name} ${m.id} ${m.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  const toggle = async (m: UserRow) => {
    setBusy(m.id);
    notify(await users.setSuspended(m.id, !m.suspended));
    setBusy(null);
  };

  const addLibrarian = async (e: FormEvent) => {
    e.preventDefault();
    if (!USE_MOCK && password.length < 6) {
      notify({ ok: false, message: 'Give the librarian a password of at least 6 characters.' });
      return;
    }
    setBusy('add');
    const result = await users.addLibrarian(name, email, password);
    setBusy(null);
    notify(result);
    if (result.ok) {
      setName('');
      setEmail('');
      setPassword('');
    }
  };

  return (
    <>
      {header}

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'members'} className={`tab${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>
          Members ({all.filter(borrows).length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'staff'} className={`tab${tab === 'staff' ? ' active' : ''}`} onClick={() => setTab('staff')}>
          Staff ({all.filter((m) => !borrows(m)).length})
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
              {list.map((m) => (
                <tr key={m.id}>
                  <td className="title-cell"><strong>{m.name}</strong><span>{m.email}</span></td>
                  <td>{m.id}</td>
                  <td>{ROLE[m.role]}</td>
                  {tab === 'members' && <td>{m.activeLoans}</td>}
                  {tab === 'members' && <td>{m.finesOwed > 0 ? <Badge tone="danger">{formatCedis(m.finesOwed)}</Badge> : formatCedis(0)}</td>}
                  <td>{m.suspended ? <Badge tone="danger">Suspended</Badge> : <Badge tone="success">Active</Badge>}</td>
                  <td className="tight">
                    {m.role !== 'admin' && (
                      <button
                        type="button"
                        className={`btn btn--sm ${m.suspended ? 'btn--outline' : 'btn--danger'}`}
                        disabled={busy === m.id}
                        onClick={() => toggle(m)}
                      >
                        {busy === m.id ? 'Saving…' : m.suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr><td colSpan={7} className="placeholder">No one matches “{q}”.</td></tr>
              )}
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
            {!USE_MOCK && (
              <label className="field">
                <span className="field__label">Temporary password</span>
                <input className="input" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
            <button className="btn" type="submit" disabled={busy === 'add'}>{busy === 'add' ? 'Adding…' : 'Add librarian'}</button>
          </form>
          {!USE_MOCK && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>The staff ID (L0002, L0003…) is created automatically. Share the password with the librarian privately.</p>}
        </section>
      )}
    </>
  );
}
