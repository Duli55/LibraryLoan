import type { Loan } from '../data/types';
import { formatDate } from '../lib/dates';
import { Link } from '../lib/router';
import { loanStatus, useStore } from '../lib/store';
import { Badge } from './ui';
import { useToast } from './Toast';

/** "Currently borrowed" / "Active loans" table with Renew buttons. */
export function LoansTable({ loans }: { loans: Loan[] }) {
  const store = useStore();
  const notify = useToast();

  if (loans.length === 0) {
    return (
      <p className="placeholder">
        You have no books out. <Link to="/catalog" className="link">Search the catalog</Link>
      </p>
    );
  }

  const sorted = [...loans].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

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
          {sorted.map((loan) => {
            const book = store.getBook(loan.bookId)!;
            const status = loanStatus(loan);
            return (
              <tr key={loan.id}>
                <td className="title-cell">
                  <Link to={`/books/${book.id}`}>
                    <strong>{book.title}</strong>
                  </Link>
                  <span>{book.authors}</span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatDate(loan.dueDate)}</td>
                <td>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </td>
                <td className="tight">
                  <button className="btn btn--outline" type="button" onClick={() => notify(store.renew(loan.id))}>
                    Renew
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
