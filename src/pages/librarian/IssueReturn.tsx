import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { BookCover, PageHeader, initials } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { addDays, formatCedis, formatDate } from '../../lib/dates';
import { fineFor, isBorrower, useStore } from '../../lib/store';

type Mode = 'issue' | 'return';

export default function IssueReturn() {
  const store = useStore();
  const notify = useToast();
  const [memberId, setMemberId] = useState('');
  const [barcode, setBarcode] = useState('');
  const [mode, setMode] = useState<Mode>('issue');
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const member = store.getMember(memberId.trim());
  const validMember = member && isBorrower(member) ? member : undefined;
  const memberLoans = validMember ? store.loans.filter((l) => l.memberId === validMember.id) : [];
  const memberFines = validMember
    ? store.pastLoans.filter((p) => p.memberId === validMember.id && !p.finePaid).reduce((s, p) => s + p.fine, 0) +
      memberLoans.reduce((s, l) => s + fineFor(l), 0)
    : 0;

  const found = barcode.trim() ? store.findCopy(barcode) : undefined;
  const loanForCopy = store.loans.find((l) => l.barcode === barcode.trim().toUpperCase());

  const canConfirm = Boolean(found) && (mode === 'issue' ? Boolean(validMember) : Boolean(loanForCopy));

  const reset = (currentMode: Mode) => {
    setBarcode('');
    if (currentMode === 'issue') {
      setMemberId('');
    }
    requestAnimationFrame(() => barcodeInputRef.current?.focus());
  };

  const confirm = () => {
    if (!canConfirm) return;
    const result = mode === 'issue' ? store.issue(memberId, barcode) : store.returnCopy(barcode);
    notify(result);
    if (result.ok) reset(mode);
  };

  const handleModeButton = (targetMode: Mode) => {
    if (mode !== targetMode) {
      setMode(targetMode);
      requestAnimationFrame(() => barcodeInputRef.current?.focus());
      return;
    }

    if (targetMode === 'issue') {
      if (!validMember) {
        notify({ ok: false, message: 'Enter a valid member library ID.' });
        return;
      }
      if (!barcode.trim()) {
        notify({ ok: false, message: 'Scan or enter a barcode to issue.' });
        barcodeInputRef.current?.focus();
        return;
      }
    } else {
      if (!barcode.trim()) {
        notify({ ok: false, message: 'Scan or enter a barcode to return.' });
        barcodeInputRef.current?.focus();
        return;
      }
    }

    const result = targetMode === 'issue' ? store.issue(memberId, barcode) : store.returnCopy(barcode);
    notify(result);
    if (result.ok) reset(targetMode);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    confirm();
  };

  return (
    <>
      <PageHeader title="Issue / Return" subtitle="Process a checkout or return at the desk" />

      <form className="desk" onSubmit={handleSubmit}>
        <section className="card">
          <h2 className="card__title">1. Member</h2>
          <label className="field">
            <span className="field__label">Library ID</span>
            <input
              className="input"
              placeholder="e.g. 10987654"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              disabled={mode === 'return'}
            />
          </label>

          {mode === 'issue' &&
            (validMember ? (
              <div className="member-chip">
                <div className="avatar">{initials(validMember.name)}</div>
                <div>
                  <strong>{validMember.name}</strong>
                  <p className="muted">
                    {validMember.role === 'staff' ? 'Staff' : 'Student'} · {memberLoans.length} active{' '}
                    {memberLoans.length === 1 ? 'loan' : 'loans'} · {memberFines > 0 ? `${formatCedis(memberFines)} owed` : 'No fines'}
                  </p>
                </div>
              </div>
            ) : (
              memberId.trim() && <p className="muted">No member with that ID.</p>
            ))}
          {mode === 'return' && <p className="muted">Returns don’t need a member. Just scan the item.</p>}

          <h2 className="card__title step">2. Item</h2>
          <label className="field">
            <span className="field__label">Scan or enter barcode</span>
            <input
              ref={barcodeInputRef}
              className="input"
              placeholder="e.g. CS-0051-02"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
          </label>

          <div className="actions" style={{ paddingTop: 0 }}>
            <button
              className={`btn${mode === 'issue' ? '' : ' btn--outline'}`}
              type="button"
              onClick={() => handleModeButton('issue')}
              aria-pressed={mode === 'issue'}
            >
              Issue book
            </button>
            <button
              className={`btn${mode === 'return' ? '' : ' btn--outline'}`}
              type="button"
              onClick={() => handleModeButton('return')}
              aria-pressed={mode === 'return'}
            >
              Return book
            </button>
          </div>
        </section>

        <section className="card">
          <h2 className="card__title">{mode === 'issue' ? 'Loan summary' : 'Return summary'}</h2>

          {!found ? (
            <p className="placeholder">{barcode.trim() ? 'No item matches that barcode.' : 'Scan an item to see the summary.'}</p>
          ) : (
            <>
              <div className="summary-book">
                <BookCover book={found.book} />
                <div>
                  <strong style={{ fontSize: 16 }}>{found.book.title}</strong>
                  <p className="muted">
                    {found.copyLabel} · {found.book.authors}
                  </p>
                </div>
              </div>

              <table className="table table--kv">
                <tbody>
                  {mode === 'issue' ? (
                    <>
                      <tr><td>Issue date</td><td>{formatDate(store.today)}</td></tr>
                      <tr><td>Due date</td><td>{formatDate(addDays(store.today, found.book.loanPeriodDays))}</td></tr>
                      <tr><td>Loan period</td><td>{found.book.loanPeriodDays} days</td></tr>
                      <tr>
                        <td>Loans after issue</td>
                        <td>{validMember ? `${memberLoans.length + 1} of ${store.settings.maxLoans}` : '—'}</td>
                      </tr>
                    </>
                  ) : loanForCopy ? (
                    <>
                      <tr><td>Borrowed by</td><td>{store.getMember(loanForCopy.memberId)?.name}</td></tr>
                      <tr><td>Borrowed</td><td>{formatDate(loanForCopy.borrowedOn)}</td></tr>
                      <tr><td>Due date</td><td>{formatDate(loanForCopy.dueDate)}</td></tr>
                      <tr><td>Late fine</td><td>{formatCedis(fineFor(loanForCopy))}</td></tr>
                    </>
                  ) : (
                    <tr><td colSpan={2}>This copy isn’t on loan.</td></tr>
                  )}
                </tbody>
              </table>

              <button
                className="btn btn--block"
                type="submit"
                disabled={!canConfirm}
              >
                {mode === 'issue' ? 'Confirm loan' : 'Confirm return'}
              </button>
            </>
          )}
        </section>
      </form>
    </>
  );
}
