import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouter } from '../lib/router';
import { ApiStatus } from './ApiStatus';
import { useStore } from '../lib/store';

const MEMBER_NAV = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/catalog', label: 'Search catalog' },
  { to: '/loans', label: 'My loans' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/fines', label: 'Fines' },
  { to: '/help', label: 'Help & Support' },
];


const STAFF_NAV = [
  { to: '/staff', label: 'Overview' },
  { to: '/staff/desk', label: 'Issue / Return' },
  { to: '/staff/catalog', label: 'Catalog' },
  { to: '/staff/members', label: 'Members' },
  { to: '/staff/overdues', label: 'Overdues' },
  { to: '/staff/reports', label: 'Reports' },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/books', label: 'Books' },
  { to: '/admin/fines', label: 'Fines' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/settings', label: 'Settings' },
];

const ROLE_LABEL = { student: 'Student', staff: 'Staff', librarian: 'Librarian', admin: 'Admin' };

export function AppShell({ children }: { children: ReactNode }) {
  const { path } = useRouter();
  const { currentMember, signOut } = useStore();
  const role = currentMember?.role;
  const canUseTheme =
  role === 'student' ||
  role === 'staff' ||
  role === 'librarian';
  const [dark, setDark] = useState(() => localStorage.getItem('libraloan.theme') === 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = canUseTheme && dark ? 'dark' : '';
    if (canUseTheme) localStorage.setItem('libraloan.theme', dark ? 'dark' : 'light');
  }, [canUseTheme, dark]);
  const nav = role === 'admin' ? ADMIN_NAV : role === 'librarian' ? STAFF_NAV : MEMBER_NAV;

  // Highlight the closest matching item ("/books/x" counts as "Search catalog").
  const activeTo =
    [...nav].sort((a, b) => b.to.length - a.to.length).find((n) => path === n.to || path.startsWith(`${n.to}/`))?.to ??
    (path.startsWith('/books/') ? (role === 'admin' ? '/admin/books' : role === 'librarian' ? '/staff/catalog' : '/catalog') : '');

  return (
    <div className={`shell${role === 'admin' ? ' shell--admin' : ''}`}>
      <aside className={`sidebar${role === 'admin' ? ' sidebar--admin' : ''}`}>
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
            <ApiStatus />
            {canUseTheme && (
              <button type="button" onClick={() => setDark((d) => !d)} aria-pressed={dark}>
                {dark ? 'Light mode' : 'Dark mode'}
              </button>
            )}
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