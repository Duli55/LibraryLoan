import { useState, type FormEvent } from 'react';
import { Badge, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { CATEGORIES, FORMATS } from '../../data/mock';
import type { Book } from '../../data/types';
import { useAdminBooks } from '../../lib/adminData';
import { USE_MOCK } from '../../lib/api';
import { Link } from '../../lib/router';
import type { NewBook } from '../../lib/store';

const EMPTY: NewBook = { title: '', authors: '', category: CATEGORIES[0], format: 'Print book', shelf: '', copies: 1 };

export default function AdminBooks() {
  const books = useAdminBooks();
  const notify = useToast();
  const [form, setForm] = useState<NewBook>(EMPTY);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); // book id, or "add"

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy('add');
    const result = await books.addBook(form);
    setBusy(null);
    notify(result);
    if (result.ok) {
      setForm(EMPTY);
      setOpen(false);
    }
  };

  const addCopy = async (id: string) => {
    setBusy(id);
    notify(await books.addCopies(id, 1));
    setBusy(null);
  };

  const set = <K extends keyof NewBook>(k: K, v: NewBook[K]) => setForm((f) => ({ ...f, [k]: v }));

  if (!books.data) {
    return (
      <>
        <PageHeader title="Books" subtitle="Titles and copies in the library" search={false} />
        {books.error ? <ErrorState message={books.error} onRetry={books.reload} /> : <LoadingState label="Loading books…" />}
      </>
    );
  }
  const list = books.data;

  return (
    <>
      <PageHeader
        title="Books"
        subtitle={`${list.length} titles · ${list.reduce((n, b) => n + b.copies, 0)} copies`}
        search={false}
      />

      {open ? (
        <section className="card">
          <h2 className="card__title">Add a book</h2>
          <form className="form-grid" onSubmit={submit}>
            <label className="field" style={{ gridColumn: 'span 2' }}>
              <span className="field__label">Title</span>
              <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Computer Networks" />
            </label>
            <label className="field">
              <span className="field__label">Authors</span>
              <input className="input" value={form.authors} onChange={(e) => set('authors', e.target.value)} placeholder="e.g. Tanenbaum" />
            </label>
            <label className="field">
              <span className="field__label">Category</span>
              <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Format</span>
              <select className="input" value={form.format} onChange={(e) => set('format', e.target.value as Book['format'])}>
                {FORMATS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Shelf</span>
              <input className="input" value={form.shelf} onChange={(e) => set('shelf', e.target.value)} placeholder="e.g. CS 004.6" />
            </label>
            <label className="field">
              <span className="field__label">Number of copies</span>
              <input className="input" type="number" min={1} max={50} value={form.copies} onChange={(e) => set('copies', Number(e.target.value))} />
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn" type="submit" disabled={busy === 'add'}>{busy === 'add' ? 'Adding…' : 'Add book'}</button>
              <button className="btn btn--outline" type="button" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </section>
      ) : (
        <div><button className="btn" type="button" onClick={() => setOpen(true)}>+ Add a book</button></div>
      )}

      <section className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Title</th><th>Category</th><th>Shelf</th><th>Copies</th><th>Availability</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id}>
                  <td className="title-cell">
                    {/* Book pages still use sample data until NK's GET /books/:id exists. */}
                    {USE_MOCK ? <Link to={`/books/${b.id}`}><strong>{b.title}</strong></Link> : <strong>{b.title}</strong>}
                    <span>{b.authors}</span>
                  </td>
                  <td>{b.category}</td>
                  <td>{b.shelf}</td>
                  <td>{b.copies}</td>
                  <td><Badge tone={b.availability.tone}>{b.availability.label}</Badge></td>
                  <td className="tight">
                    <button type="button" className="btn btn--outline btn--sm" disabled={busy === b.id} onClick={() => addCopy(b.id)}>
                      {busy === b.id ? 'Adding…' : '+ 1 copy'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
