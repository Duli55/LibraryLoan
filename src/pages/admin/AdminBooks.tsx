import { useState, type FormEvent } from 'react';
import { Badge, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { CATEGORIES, FORMATS } from '../../data/mock';
import type { Book } from '../../data/types';
import { Link } from '../../lib/router';
import { availability, useStore, type NewBook } from '../../lib/store';

const EMPTY: NewBook = { title: '', authors: '', category: CATEGORIES[0], format: 'Print book', shelf: '', copies: 1 };

export default function AdminBooks() {
  const store = useStore();
  const notify = useToast();
  const [form, setForm] = useState<NewBook>(EMPTY);
  const [open, setOpen] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = store.addBook(form);
    notify(result);
    if (result.ok) {
      setForm(EMPTY);
      setOpen(false);
    }
  };

  const set = <K extends keyof NewBook>(k: K, v: NewBook[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <PageHeader
        title="Books"
        subtitle={`${store.books.length} titles · ${store.books.reduce((n, b) => n + b.copies.length, 0)} copies`}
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
              <button className="btn" type="submit">Add book</button>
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
              {store.books.map((b) => {
                const a = availability(b, store.reservations, store.loans);
                return (
                  <tr key={b.id}>
                    <td className="title-cell">
                      <Link to={`/books/${b.id}`}><strong>{b.title}</strong></Link>
                      <span>{b.authors}</span>
                    </td>
                    <td>{b.category}</td>
                    <td>{b.shelf}</td>
                    <td>{b.copies.length}</td>
                    <td><Badge tone={a.tone}>{a.label}</Badge></td>
                    <td className="tight">
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => notify(store.addCopies(b.id, 1))}>
                        + 1 copy
                      </button>
                    </td>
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
