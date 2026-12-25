import { useState } from 'react';
import { formatDate } from '../lib/dates';
import type { LoanRow } from '../lib/memberData';
import { Link } from '../lib/router';
import type { Result } from '../lib/store';
import { Badge } from './ui';
import { useToast } from './Toast';

/** "Currently borrowed" / "Active loans" table with Renew buttons. */
export function LoansTable({ loans, onRenew }: { loans: LoanRow[]; onRenew: (loanId: string) => Promise<Result> }) {
  const notify = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  if (loans.length === 0) {
    return (
      <p className="placeholder">
        You have no books out. <Link to="/catalog" className="link">Search the catalog</Link>
      </p>
    );
  }

  const sorted = [...loans].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const renew = async (id: string) => {
    setBusy(id);
    notify(await onRenew(id));
    setBusy(null);
  };

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Due date</th>
            <th>Status</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((loan) => (
            <tr key={loan.id}>
              <td className="title-cell">
                <Link to={`/books/${loan.book.id}`}>
                  <strong>{loan.book.title}</strong>
                </Link>
                <span>{loan.book.authors}</span>
              </td>
              <td style={{ whiteSpace: 'nowrap' }}>{formatDate(loan.dueDate)}</td>
              <td>
                <Badge tone={loan.status.tone}>{loan.status.label}</Badge>
              </td>
              <td className="tight">
                <button className="btn btn--outline" type="button" disabled={busy === loan.id} onClick={() => renew(loan.id)}>
                  {busy === loan.id ? 'Renewing…' : 'Renew'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
