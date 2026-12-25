import { useEffect, type ReactNode } from 'react';
import { AppShell } from './components/AppShell';
import { matchPath, useRouter } from './lib/router';
import { useStore } from './lib/store';
import SignIn from './pages/SignIn';
import BookDetails from './pages/member/BookDetails';
import Catalog from './pages/member/Catalog';
import Dashboard from './pages/member/Dashboard';
import Fines from './pages/member/Fines';
import MyLoans from './pages/member/MyLoans';
import Reservations from './pages/member/Reservations';
import Help from './pages/member/Help';

import IssueReturn from './pages/librarian/IssueReturn';
import Overview from './pages/librarian/Overview';
import { StaffCatalog, StaffMembers, StaffOverdues, StaffReports } from './pages/librarian/StaffLists';
import AdminOverview from './pages/admin/AdminOverview';
import AdminUsers from './pages/admin/AdminUsers';
import AdminBooks from './pages/admin/AdminBooks';
import AdminFines from './pages/admin/AdminFines';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

type Area = 'member' | 'librarian' | 'admin' | 'any';

interface Route {
  path: string;
  area: Area;
  render: (params: Record<string, string>) => ReactNode;
}

/** Add new screens here. */
const ROUTES: Route[] = [
  { path: '/dashboard', area: 'member', render: () => <Dashboard /> },
  { path: '/catalog', area: 'member', render: () => <Catalog /> },
  { path: '/loans', area: 'member', render: () => <MyLoans /> },
  { path: '/reservations', area: 'member', render: () => <Reservations /> },
  { path: '/fines', area: 'member', render: () => <Fines /> },
    { path: '/help', area: 'member', render: () => <Help /> },

  { path: '/books/:id', area: 'any', render: (p) => <BookDetails id={p.id} /> },
  { path: '/staff', area: 'librarian', render: () => <Overview /> },
  { path: '/staff/desk', area: 'librarian', render: () => <IssueReturn /> },
  { path: '/staff/catalog', area: 'librarian', render: () => <StaffCatalog /> },
  { path: '/staff/members', area: 'librarian', render: () => <StaffMembers /> },
  { path: '/staff/overdues', area: 'librarian', render: () => <StaffOverdues /> },
  { path: '/staff/reports', area: 'librarian', render: () => <StaffReports /> },
  { path: '/admin', area: 'admin', render: () => <AdminOverview /> },
  { path: '/admin/users', area: 'admin', render: () => <AdminUsers /> },
  { path: '/admin/books', area: 'admin', render: () => <AdminBooks /> },
  { path: '/admin/fines', area: 'admin', render: () => <AdminFines /> },
  { path: '/admin/reports', area: 'admin', render: () => <AdminReports /> },
  { path: '/admin/settings', area: 'admin', render: () => <AdminSettings /> },
];

export default function App() {
  const { path, navigate } = useRouter();
  const { currentMember } = useStore();
  const role = currentMember?.role;
  const home = role === 'admin' ? '/admin' : role === 'librarian' ? '/staff' : '/dashboard';

  let match: { route: Route; params: Record<string, string> } | undefined;
  for (const route of ROUTES) {
    const params = matchPath(route.path, path);
    if (params) {
      match = { route, params };
      break;
    }
  }

  const area: Area = role === 'admin' ? 'admin' : role === 'librarian' ? 'librarian' : 'member';
  const allowed = match && (match.route.area === 'any' || match.route.area === area);

  // Unknown or wrong-area paths go to the user's home page.
  useEffect(() => {
    if (currentMember && !allowed) navigate(home);
  }, [currentMember, allowed, home, navigate]);

  if (!currentMember) return <SignIn />;
  if (!match || !allowed) return null;

  return <AppShell>{match.route.render(match.params)}</AppShell>;
}
