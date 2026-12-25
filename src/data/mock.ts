import type { Book, Loan, Member, PastLoan, Reservation, Settings, Transaction } from './types';

/**
 * Mock data for the frontend. Replace these with API calls once the backend exists.
 * "Today" is fixed to match the Figma designs (Tuesday, 24 November 2026).
 */
export const TODAY = '2026-11-24';
export const MAX_LOANS = 5;
export const DAILY_FINE = 0.5; // GH₵ per day overdue
export const ACTIVE_MEMBERS = 1284;

export const DEFAULT_SETTINGS: Settings = {
  maxLoans: MAX_LOANS,
  loanPeriodDays: 14,
  dailyFine: DAILY_FINE,
  renewalsPerSemester: 5,
  holdDays: 3,
};
export const BASE_LOANS_TODAY = 24;
export const BASE_RETURNS_TODAY = 18;

export const CATEGORIES = ['Computer Science', 'Literature', 'Mathematics', 'Business', 'Law', 'Medicine'];
export const FORMATS = ['Print book', 'E-book'];

export const members: Member[] = [
  { id: '10987654', name: 'Abena Mensah', email: 'abena.mensah@st.ug.edu.gh', role: 'student', renewalsLeft: 5 },
  { id: '10987655', name: 'Yaw Owusu', email: 'yaw.owusu@st.ug.edu.gh', role: 'student', renewalsLeft: 5 },
  { id: '10987656', name: 'Efua Asante', email: 'efua.asante@st.ug.edu.gh', role: 'student', renewalsLeft: 4 },
  { id: '10987657', name: 'Kwame Adjei', email: 'kwame.adjei@st.ug.edu.gh', role: 'student', renewalsLeft: 2 },
  { id: '10987658', name: 'Ama Sarpong', email: 'ama.sarpong@ug.edu.gh', role: 'staff', renewalsLeft: 5 },
  { id: 'L0001', name: 'Kofi Boateng', email: 'kofi.boateng@ug.edu.gh', role: 'librarian', renewalsLeft: 0 },
  { id: 'A0001', name: 'Akosua Darko', email: 'admin@ug.edu.gh', role: 'admin', renewalsLeft: 0 },
];

export const books: Book[] = [
  {
    id: 'introduction-to-algorithms',
    title: 'Introduction to Algorithms',
    authors: 'Cormen, Leiserson, Rivest, Stein',
    category: 'Computer Science',
    format: 'Print book',
    shelf: 'CS 005.13',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#7c3aed',
    copies: [
      { barcode: 'CS-0513-01', label: 'Copy 1', status: 'out' },
      { barcode: 'CS-0513-02', label: 'Copy 2', status: 'out' },
    ],
  },
  {
    id: 'the-pragmatic-programmer',
    title: 'The Pragmatic Programmer',
    authors: 'Hunt & Thomas',
    category: 'Computer Science',
    format: 'Print book',
    shelf: 'CS 005.1',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#1d4ed8',
    copies: [
      { barcode: 'CS-0050-01', label: 'Copy 1', status: 'in' },
      { barcode: 'CS-0050-02', label: 'Copy 2', status: 'out' },
    ],
  },
  {
    id: 'database-system-concepts',
    title: 'Database System Concepts',
    authors: 'Silberschatz, Korth, Sudarshan',
    category: 'Computer Science',
    format: 'Print book',
    shelf: 'CS 005.74',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#047857',
    copies: [
      { barcode: 'CS-0574-01', label: 'Copy 1', status: 'out' },
      { barcode: 'CS-0574-02', label: 'Copy 2', status: 'in' },
      { barcode: 'CS-0574-03', label: 'Copy 3', status: 'in' },
      { barcode: 'CS-0574-04', label: 'Copy 4', status: 'in' },
    ],
  },
  {
    id: 'operating-system-concepts',
    title: 'Operating System Concepts',
    authors: 'Silberschatz, Galvin, Gagne',
    category: 'Computer Science',
    format: 'Print book',
    shelf: 'CS 005.43',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#be123c',
    copies: [
      { barcode: 'CS-0543-01', label: 'Copy 1', status: 'held' },
      { barcode: 'CS-0543-02', label: 'Copy 2', status: 'out' },
    ],
  },
  {
    id: 'clean-code',
    title: 'Clean Code',
    authors: 'Robert C. Martin',
    category: 'Computer Science',
    format: 'Print book',
    shelf: 'CS 005.1',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#0f4c5c',
    copies: [
      { barcode: 'CS-0051-01', label: 'Copy 1', status: 'in' },
      { barcode: 'CS-0051-02', label: 'Copy 2', status: 'in' },
      { barcode: 'CS-0051-03', label: 'Copy 3', status: 'out' },
    ],
  },
  {
    id: 'things-fall-apart',
    title: 'Things Fall Apart',
    authors: 'Chinua Achebe',
    category: 'Literature',
    format: 'Print book',
    shelf: 'LIT 823.9',
    branch: 'Main Library',
    loanPeriodDays: 14,
    coverColor: '#b45309',
    copies: [
      { barcode: 'LIT-8239-01', label: 'Copy 1', status: 'out' },
      { barcode: 'LIT-8239-02', label: 'Copy 2', status: 'in' },
    ],
  },
];

export const loans: Loan[] = [
  { id: 'ln-1', bookId: 'clean-code', barcode: 'CS-0051-03', memberId: '10987654', borrowedOn: '2026-11-17', dueDate: '2026-12-01' },
  { id: 'ln-2', bookId: 'database-system-concepts', barcode: 'CS-0574-01', memberId: '10987654', borrowedOn: '2026-12-01', dueDate: '2026-12-15' },
  { id: 'ln-3', bookId: 'things-fall-apart', barcode: 'LIT-8239-01', memberId: '10987654', borrowedOn: '2026-12-06', dueDate: '2026-12-20' },
  { id: 'ln-4', bookId: 'introduction-to-algorithms', barcode: 'CS-0513-01', memberId: '10987657', borrowedOn: '2026-11-01', dueDate: '2026-11-15' },
  { id: 'ln-5', bookId: 'introduction-to-algorithms', barcode: 'CS-0513-02', memberId: '10987655', borrowedOn: '2026-11-18', dueDate: '2026-12-02' },
  { id: 'ln-6', bookId: 'the-pragmatic-programmer', barcode: 'CS-0050-02', memberId: '10987658', borrowedOn: '2026-11-07', dueDate: '2026-11-21' },
  { id: 'ln-7', bookId: 'operating-system-concepts', barcode: 'CS-0543-02', memberId: '10987656', borrowedOn: '2026-11-24', dueDate: '2026-12-08' },
];

export const pastLoans: PastLoan[] = [
  { id: 'pl-1', bookId: 'introduction-to-algorithms', memberId: '10987654', borrowedOn: '2026-10-02', returnedOn: '2026-10-14', fine: 0, finePaid: true },
  { id: 'pl-2', bookId: 'the-pragmatic-programmer', memberId: '10987654', borrowedOn: '2026-09-09', returnedOn: '2026-09-26', fine: 3, finePaid: true },
  { id: 'pl-3', bookId: 'database-system-concepts', memberId: '10987657', borrowedOn: '2026-10-01', returnedOn: '2026-10-24', fine: 4.5, finePaid: false },
  { id: 'pl-4', bookId: 'clean-code', memberId: '10987655', borrowedOn: '2026-10-10', returnedOn: '2026-10-28', fine: 2, finePaid: false },
];

export const reservations: Reservation[] = [
  { id: 'rs-1', bookId: 'operating-system-concepts', memberId: '10987654', placedOn: '2026-11-10', status: 'ready', holdUntil: '2026-11-27' },
  { id: 'rs-2', bookId: 'introduction-to-algorithms', memberId: '10987654', placedOn: '2026-11-20', status: 'waiting' },
  { id: 'rs-3', bookId: 'operating-system-concepts', memberId: '10987655', placedOn: '2026-11-21', status: 'waiting' },
];

export const transactions: Transaction[] = [
  { id: 'tx-1', memberId: '10987654', bookId: 'clean-code', action: 'Borrowed', time: '10:42' },
  { id: 'tx-2', memberId: '10987655', bookId: 'things-fall-apart', action: 'Returned', time: '10:15' },
  { id: 'tx-3', memberId: '10987656', bookId: 'operating-system-concepts', action: 'Borrowed', time: '09:58' },
  { id: 'tx-4', memberId: '10987657', bookId: 'database-system-concepts', action: 'Returned', time: '09:30' },
];
