/** student/staff borrow books · librarian runs the desk · admin manages the whole system */
export type Role = 'student' | 'staff' | 'librarian' | 'admin';

export interface Member {
  id: string; // library ID, e.g. "10987654"
  name: string;
  email: string;
  role: Role;
  renewalsLeft: number;
  suspended?: boolean; // set by an admin; suspended accounts can't sign in or borrow
}

export type CopyStatus = 'in' | 'out' | 'held';

export interface Copy {
  barcode: string; // e.g. "CS-0051-02"
  label: string; // e.g. "Copy 2"
  status: CopyStatus;
}

export interface Book {
  id: string;
  title: string;
  authors: string;
  category: string;
  format: 'Print book' | 'E-book';
  shelf: string; // e.g. "CS 005.1"
  branch: string; // e.g. "Main Library"
  loanPeriodDays: number;
  coverColor: string;
  copies: Copy[];
}

export interface Loan {
  id: string;
  bookId: string;
  barcode: string;
  memberId: string;
  borrowedOn: string; // ISO date YYYY-MM-DD
  dueDate: string;
}

export interface PastLoan {
  id: string;
  bookId: string;
  memberId: string;
  borrowedOn: string;
  returnedOn: string;
  fine: number; // GH₵
  finePaid: boolean;
}

export interface Reservation {
  id: string;
  bookId: string;
  memberId: string;
  placedOn: string;
  status: 'waiting' | 'ready';
  holdUntil?: string;
}

export interface Transaction {
  id: string;
  memberId: string;
  bookId: string;
  action: 'Borrowed' | 'Returned';
  time: string; // "10:42"
}

/** Library-wide rules an admin can change. */
export interface Settings {
  maxLoans: number;
  loanPeriodDays: number;
  dailyFine: number; // GH₵ per late day
  renewalsPerSemester: number;
  holdDays: number; // days a ready reservation is kept
}

export interface User {
  memberId: string;
  /** Live mode only: the member as the backend returned it at sign-in. */
  member?: Member;
}
