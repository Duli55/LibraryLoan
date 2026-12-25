import { useState, type FormEvent } from 'react';
import { BookCover, Spinner } from '../components/ui';
import { USE_MOCK } from '../lib/api';
import { useStore, type SignInMode } from '../lib/store';

const COPY: Record<SignInMode, { title: string; hint: string; label: string; placeholder: string }> = {
  member: { title: 'Sign in', hint: 'Use your library ID or student email.', label: 'Library ID or email', placeholder: 'e.g. 10987654' },
  staff: { title: 'Staff sign in', hint: 'For librarians at the issue/return desk.', label: 'Staff ID or email', placeholder: 'e.g. L0001' },
  admin: { title: 'Admin sign in', hint: 'For the library administrator only.', label: 'Admin ID or email', placeholder: 'e.g. A0001' },
};

export default function SignIn() {
  const { signIn, books } = useStore();
  const [mode, setMode] = useState<SignInMode>('member');
  const copy = COPY[mode];
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const heroBooks = ['clean-code', 'things-fall-apart', 'the-pragmatic-programmer']
    .map((bid) => books.find((b) => b.id === bid))
    .filter((b) => b !== undefined);

  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setInfo('');
    setError('');
    setPending(true);
    const result = await signIn(id, password, mode, remember);
    setPending(false);
    if (!result.ok) setError(result.message);
    // On success the app re-renders into the dashboard.
  };

  const switchMode = (m: SignInMode) => {
    setMode(m);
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
            <h1>{copy.title}</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              {copy.hint}
            </p>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {info && <div className="muted">{info}</div>}

          <label className="field">
            <span className="field__label">{copy.label}</span>
            <input
              className="input"
              placeholder={copy.placeholder}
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

          <button className={`btn btn--block${pending ? ' is-loading' : ''}`} type="submit" disabled={pending}>
            {pending ? <><Spinner size={16} /> Signing in…</> : 'Sign in'}
          </button>

          <p className="muted signin__modes">
            {(['member', 'staff', 'admin'] as SignInMode[])
              .filter((m) => m !== mode)
              .map((m, i) => (
                <span key={m}>
                  {i > 0 && ' · '}
                  <button type="button" className="link" onClick={() => switchMode(m)}>
                    {COPY[m].title}
                  </button>
                </span>
              ))}
          </p>

          <p className="muted" style={{ textAlign: 'center', fontSize: 12 }}>
            {USE_MOCK ? (
              <>
                Demo accounts (any password): member <b>10987654</b> · librarian <b>L0001</b> · admin <b>A0001</b>
              </>
            ) : (
              <>
                Seeded accounts (password <b>password123</b>): member <b>10987654</b> · librarian <b>L0001</b>
              </>
            )}
          </p>
        </form>
      </section>
    </div>
  );
}
