import type { ReactNode } from 'react';
import { Link, useRouter } from '../lib/router';
import { useStore } from '../lib/store';

const MEMBER_NAV = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/catalog', label: 'Search catalog' },
  { to: '/loans', label: 'My loans' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/fines', label: 'Fines' },
];

const STAFF_NAV = [
  { to: '/staff', label: 'Overview' },
  { to: '/staff/desk', label: 'Issue / Return' },
  { to: '/staff/catalog', label: 'Catalog' },
  { to: '/staff/members', label: 'Members' },
  { to: '/staff/overdues', label: 'Overdues' },
  { to: '/staff/reports', label: 'Reports' },
];

const ROLE_LABEL = { student: 'Student', staff: 'Staff', librarian: 'Librarian' };

export function AppShell({ children }: { children: ReactNode }) {
  const { path } = useRouter();
  const { currentMember, signOut } = useStore();
  const isLibrarian = currentMember?.role === 'librarian';
  const nav = isLibrarian ? STAFF_NAV : MEMBER_NAV;

  // Highlight the closest matching item ("/books/x" counts as "Search catalog").
  const activeTo =
    [...nav].sort((a, b) => b.to.length - a.to.length).find((n) => path === n.to || path.startsWith(`${n.to}/`))?.to ??
    (path.startsWith('/books/') ? '/catalog' : '');

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo">
          Libra<span>Loan</span>
        </div>
        <nav className="nav" aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={activeTo === item.to ? 'active' : undefined}
              aria-current={activeTo === item.to ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {currentMember && (
          <div className="sidebar__footer">
            <span>
              {currentMember.name} · {ROLE_LABEL[currentMember.role]}
            </span>
            <button type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
        )}
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
