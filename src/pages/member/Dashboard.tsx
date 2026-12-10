import { Badge, BookCover, PageHeader, StatCard } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { LoansTable } from '../../components/LoansTable';
import { formatDate, formatLong } from '../../lib/dates';
import { Link } from '../../lib/router';
import { loanStatus, useStore } from '../../lib/store';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const store = useStore();
  const notify = useToast();
  const me = store.currentMember!;
  const myLoans = store.loans.filter((l) => l.memberId === me.id);
  const myReservations = store.reservations.filter((r) => r.memberId === me.id);
  const ready = myReservations.filter((r) => r.status === 'ready');
  const dueThisWeek = myLoans.filter((l) => {
    const d = loanStatus(l).daysLeft;
    return d >= 0 && d <= 7;
  }).length;
  const overdue = myLoans.filter((l) => loanStatus(l).daysLeft < 0).length;

  const recommended = store.books.filter((b) => !myLoans.some((l) => l.bookId === b.id)).slice(0, 4);

  return (
    <>
      <PageHeader title={`${greeting()}, ${me.name.split(' ')[0]}`} subtitle={formatLong(store.today)} />

      <div className="stats">
        <StatCard label="Books borrowed" value={myLoans.length} />
        <StatCard label="Due this week" value={dueThisWeek} tone={dueThisWeek ? 'warning' : undefined} />
        <StatCard label="Overdue" value={overdue} tone={overdue ? 'danger' : 'success'} />
        <StatCard label="Reservations" value={myReservations.length} />
      </div>

      <div className="grid-2-1">
        <section className="card">
          <h2 className="card__title">Currently borrowed</h2>
          <LoansTable loans={myLoans} />
        </section>

        <section className="card">
          <h2 className="card__title">Ready for pickup</h2>
          {ready.length === 0 && <p className="placeholder">Nothing waiting for you right now.</p>}
          {ready.map((r) => {
            const book = store.getBook(r.bookId)!;
            return (
              <div className="pickup" key={r.id}>
                <BookCover book={book} style={{ width: 70, height: 105, padding: 8 }} />
                <div>
                  <h3>
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                  </h3>
                  <p className="muted">Hold until {formatDate(r.holdUntil!)}</p>
                  <Badge tone="success">Available now</Badge>
                  <div style={{ marginTop: 10 }}>
                    <button className="btn btn--outline" type="button" onClick={() => notify(store.pickUp(r.id))}>
                      Check out
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>

      <h2 className="section-title">Recommended for you</h2>
      <div className="shelf-row">
        {recommended.map((b) => (
          <Link key={b.id} to={`/books/${b.id}`} className="shelf-item">
            <BookCover book={b} showTitle={false} />
            {b.title}
          </Link>
        ))}
      </div>
    </>
  );
}
