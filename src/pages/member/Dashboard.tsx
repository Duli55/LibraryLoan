import { useState } from 'react';
import { Badge, BookCover, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { LoansTable } from '../../components/LoansTable';
import { formatDate, formatLong } from '../../lib/dates';
import { useMemberData } from '../../lib/memberData';
import { Link } from '../../lib/router';
import { useStore } from '../../lib/store';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const me = useStore().currentMember!;
  const member = useMemberData();
  const notify = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const title = `${greeting()}, ${me.name.split(' ')[0]}`;
  if (!member.data) {
    return (
      <>
        <PageHeader title={title} />
        {member.error ? <ErrorState message={member.error} onRetry={member.reload} /> : <LoadingState label="Loading your loans…" />}
      </>
    );
  }

  const { loans, reservations, recommended, today } = member.data;
  const ready = reservations.filter((r) => r.status === 'ready');
  const dueThisWeek = loans.filter((l) => l.status.daysLeft >= 0 && l.status.daysLeft <= 7).length;
  const overdue = loans.filter((l) => l.status.daysLeft < 0).length;

  const pickUp = async (id: string) => {
    if (!member.pickUp) return;
    setBusy(id);
    notify(await member.pickUp(id));
    setBusy(null);
  };

  return (
    <>
      <PageHeader title={title} subtitle={formatLong(today)} />

      <div className="stats">
        <StatCard label="Books borrowed" value={loans.length} />
        <StatCard label="Due this week" value={dueThisWeek} tone={dueThisWeek ? 'warning' : undefined} />
        <StatCard label="Overdue" value={overdue} tone={overdue ? 'danger' : 'success'} />
        <StatCard label="Reservations" value={reservations.length} />
      </div>

      <div className="grid-2-1">
        <section className="card">
          <h2 className="card__title">Currently borrowed</h2>
          <LoansTable loans={loans} onRenew={member.renew} />
        </section>

        <section className="card">
          <h2 className="card__title">Ready for pickup</h2>
          {ready.length === 0 && <p className="placeholder">Nothing waiting for you right now.</p>}
          {ready.map((r) => (
            <div className="pickup" key={r.id}>
              <BookCover book={r.book} style={{ width: 70, height: 105, padding: 8 }} />
              <div>
                <h3>
                  <Link to={`/books/${r.book.id}`}>{r.book.title}</Link>
                </h3>
                {r.holdUntil && <p className="muted">Hold until {formatDate(r.holdUntil)}</p>}
                <Badge tone="success">Available now</Badge>
                <div style={{ marginTop: 10 }}>
                  {member.pickUp ? (
                    <button className="btn btn--outline" type="button" disabled={busy === r.id} onClick={() => pickUp(r.id)}>
                      {busy === r.id ? 'Checking out…' : 'Check out'}
                    </button>
                  ) : (
                    <p className="muted">Collect it at the library desk.</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </section>
      </div>

      {recommended.length > 0 && (
        <>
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
      )}
    </>
  );
}
