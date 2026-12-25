# LibraLoan

A library loans web app for students and librarians, built from our LibraLoan Figma file.
Members can search the catalog, borrow, renew and reserve books. Librarians can issue and return books at the desk and keep track of overdue items.

> **Status:** frontend only, using **mock data**. Nothing is saved: reloading the page resets it.

## Run it

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the built `dist/` |
| `npm run typecheck` | Type-checks only |

### Demo accounts (any password)

| Role | ID |
| --- | --- |
| Member (Abena Mensah) | `10987654` |
| Librarian (Kofi Boateng): use **Staff sign in** | `L0001` |
| Admin (Akosua Darko): use **Admin sign in** | `A0001` |

Each account type signs in on its own form, so members, librarians and the admin each see a separate part of the app.

Other members for testing the desk: `10987655`–`10987658`. Example barcodes: `CS-0051-02`, `CS-0513-01`, `LIT-8239-02`.

## Screens

| Figma frame | Route | File |
| --- | --- | --- |
| Sign in | — | `src/pages/SignIn.tsx` |
| Member dashboard | `#/dashboard` | `src/pages/member/Dashboard.tsx` |
| Search catalog | `#/catalog` | `src/pages/member/Catalog.tsx` |
| Book details | `#/books/:id` | `src/pages/member/BookDetails.tsx` |
| My loans | `#/loans` | `src/pages/member/MyLoans.tsx` |
| Librarian overview | `#/staff` | `src/pages/librarian/Overview.tsx` |
| Issue / Return | `#/staff/desk` | `src/pages/librarian/IssueReturn.tsx` |
| Admin overview *(no Figma frame yet)* | `#/admin` | `src/pages/admin/AdminOverview.tsx` |
| Admin users, books, fines, reports, settings | `#/admin/...` | `src/pages/admin/` |

**Admin vs librarian:** librarians run the desk (issue, return, overdues). The admin manages the whole library: suspends or reactivates members, adds librarians, adds books and copies, marks fines as paid, sees reports, and changes library rules (max loans, loan period, fine per day, renewals, hold time).

The sidebar links that have no Figma frame yet (Reservations, Fines, and the librarian Catalog, Members, Overdues and Reports pages) have simple working versions. Update them once they're designed.

## Connecting to the backend

The frontend talks to the backend only through **`src/lib/api.ts`**.

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_URL` to where the backend runs (default `http://localhost:4000/api`).
3. Keep `VITE_USE_MOCK=true` to use the sample data, or set it to `false` to use the real backend. The sidebar shows which one is in use: **Sample data**, **Live · connected** or **Server offline**.

Using the API in a page:

```tsx
import { api } from '../lib/api';
import { useAsync, useAction } from '../lib/useAsync';
import { LoadingState, ErrorState } from '../components/ui';

const loans = useAsync(() => api.loans.mine(), []);
if (loans.loading) return <LoadingState />;
if (loans.error) return <ErrorState message={loans.error} onRetry={loans.reload} />;

const renew = useAction(() => api.loans.renew(id), 'Renewed.');
<button className="btn" disabled={renew.pending} onClick={() => renew.run().then(notify)}>Renew</button>
```

- Errors from the backend (`{ "error": "Member already has 5 loans." }`) are shown as they are. Network problems, timeouts (15 s) and server errors get friendly messages.
- Sign-in: with `VITE_USE_MOCK=false` the Sign in page calls Abbey's `POST /auth/login` (librarians use **Staff sign in**). The token is sent as `Authorization: Bearer …` on every request; "Remember me" keeps it after the browser closes. If the server rejects the token, the app goes back to the sign-in page. Seeded accounts use the password `password123`.

## Project layout

```
src/
  data/        types.ts (data shapes) and mock.ts (fake data, "today" = 24 Nov 2026)
  lib/         store.tsx (state + actions), router.tsx (tiny hash router), dates.ts
  components/  AppShell (sidebar), LoansTable, Toast, ui.tsx (Badge, StatCard, BookCover, PageHeader)
  pages/       one file per screen
  styles/      global.css (design tokens from Figma at the top)
```

- **Colours, radii and fonts** live as CSS variables at the top of `src/styles/global.css`. Use them instead of hard-coding hex values.
- **Adding a screen:** create it in `src/pages/`, then add a line to `ROUTES` in `src/App.tsx` and, if it needs one, a sidebar link in `src/components/AppShell.tsx`.
- **Connecting a backend:** every action in `src/lib/store.tsx` (`borrow`, `renew`, `reserve`, `issue`, `returnCopy`, …) has a comment showing the API endpoint it maps to. Replace the in-memory updates with `fetch` calls when the API is ready.

## Working as a team

1. Never commit straight to `main`. Make a branch for each task: `git checkout -b yourname/short-description`.
2. Keep pull requests small, one screen or feature at a time, and ask a teammate to review.
3. Run `npm run build` before opening a PR. It must pass.
4. Pull `main` often (`git pull origin main`) to avoid big merge conflicts.
