import { useState, type FormEvent } from 'react';
import { BookCover } from '../components/ui';
import { useStore } from '../lib/store';

export default function SignIn() {
  const { signIn, books } = useStore();
  const [staff, setStaff] = useState(false);
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const heroBooks = ['clean-code', 'things-fall-apart', 'the-pragmatic-programmer']
    .map((bid) => books.find((b) => b.id === bid))
    .filter((b) => b !== undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setInfo('');
    const result = signIn(id, password, staff);
    if (!result.ok) setError(result.message);
    // On success the app re-renders into the dashboard.
  };

  const switchMode = () => {
    setStaff((s) => !s);
    setError('');
    setInfo('');
  };

  return (
    <div className="signin">
      <section className="signin__hero">
        <div className="logo">
          Libra<span>Loan</span>
        </div>
        <h1>Borrow, renew and reserve in one place.</h1>
        <p>Search the library catalog, track due dates and manage your loans from any device.</p>
        <div className="signin__covers">
          {heroBooks.map((b) => (
            <BookCover key={b.id} book={b} />
          ))}
        </div>
      </section>

      <section className="signin__panel">
        <form className="signin__form" onSubmit={submit} noValidate>
          <div>
            <h1>{staff ? 'Staff sign in' : 'Sign in'}</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              {staff ? 'Use your staff ID or work email.' : 'Use your library ID or student email.'}
            </p>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {info && <div className="muted">{info}</div>}

          <label className="field">
            <span className="field__label">{staff ? 'Staff ID or email' : 'Library ID or email'}</span>
            <input
              className="input"
              placeholder={staff ? 'e.g. L0001' : 'e.g. 10987654'}
              value={id}
              onChange={(e) => setId(e.target.value)}
              autoComplete="username"
              autoFocus
            />
          </label>
          <label className="field">
            <span className="field__label">Password</span>
            <input
              className="input"
              type="password"
              placeholder="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          <div className="signin__row">
            <label>
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button type="button" className="link" onClick={() => setInfo('Password resets are handled at the library desk for now.')}>
              Forgot password?
            </button>
          </div>

          <button className="btn btn--block" type="submit">
            Sign in
          </button>

          <p className="muted" style={{ textAlign: 'center' }}>
            {staff ? 'Not staff? ' : 'Librarian? '}
            <button type="button" className="link" onClick={switchMode}>
              {staff ? 'Member sign in' : 'Staff sign in'}
            </button>
          </p>

          <p className="muted" style={{ textAlign: 'center', fontSize: 12 }}>
            Demo accounts: member <b>10987654</b>, librarian <b>L0001</b> (any password)
          </p>
        </form>
      </section>
    </div>
  );
}
