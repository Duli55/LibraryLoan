export const DEFAULT_PASSWORD = "password123";

export const members = [
  { memberId: "10987654", name: "Abena Mensah", email: "abena.mensah@st.ug.edu.gh", role: "student", renewalsLeft: 5 },
  { memberId: "10987655", name: "Yaw Owusu", email: "yaw.owusu@st.ug.edu.gh", role: "student", renewalsLeft: 5 },
  { memberId: "10987656", name: "Efua Asante", email: "efua.asante@st.ug.edu.gh", role: "student", renewalsLeft: 4 },
  { memberId: "10987657", name: "Kwame Adjei", email: "kwame.adjei@st.ug.edu.gh", role: "student", renewalsLeft: 2 },
  { memberId: "10987658", name: "Ama Sarpong", email: "ama.sarpong@ug.edu.gh", role: "staff", renewalsLeft: 5 },
  { memberId: "L0001", name: "Kofi Boateng", email: "kofi.boateng@ug.edu.gh", role: "librarian", renewalsLeft: 0 },
  { memberId: "A0001", name: "Akosua Darko", email: "admin@ug.edu.gh", role: "admin", renewalsLeft: 0 },
] as const;

export const books = [
  {
    slug: "introduction-to-algorithms",
    title: "Introduction to Algorithms",
    authors: "Cormen, Leiserson, Rivest, Stein",
    category: "Computer Science",
    format: "Print book",
    shelf: "CS 005.13",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#7c3aed",
    copies: [
      { barcode: "CS-0513-01", label: "Copy 1", status: "out" },
      { barcode: "CS-0513-02", label: "Copy 2", status: "out" },
    ],
  },
  {
    slug: "the-pragmatic-programmer",
    title: "The Pragmatic Programmer",
    authors: "Hunt & Thomas",
    category: "Computer Science",
    format: "Print book",
    shelf: "CS 005.1",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#1d4ed8",
    copies: [
      { barcode: "CS-0050-01", label: "Copy 1", status: "in" },
      { barcode: "CS-0050-02", label: "Copy 2", status: "out" },
    ],
  },
  {
    slug: "database-system-concepts",
    title: "Database System Concepts",
    authors: "Silberschatz, Korth, Sudarshan",
    category: "Computer Science",
    format: "Print book",
    shelf: "CS 005.74",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#047857",
    copies: [
      { barcode: "CS-0574-01", label: "Copy 1", status: "out" },
      { barcode: "CS-0574-02", label: "Copy 2", status: "in" },
      { barcode: "CS-0574-03", label: "Copy 3", status: "in" },
      { barcode: "CS-0574-04", label: "Copy 4", status: "in" },
    ],
  },
  {
    slug: "operating-system-concepts",
    title: "Operating System Concepts",
    authors: "Silberschatz, Galvin, Gagne",
    category: "Computer Science",
    format: "Print book",
    shelf: "CS 005.43",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#be123c",
    copies: [
      { barcode: "CS-0543-01", label: "Copy 1", status: "held" },
      { barcode: "CS-0543-02", label: "Copy 2", status: "out" },
    ],
  },
  {
    slug: "clean-code",
    title: "Clean Code",
    authors: "Robert C. Martin",
    category: "Computer Science",
    format: "Print book",
    shelf: "CS 005.1",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#0f4c5c",
    copies: [
      { barcode: "CS-0051-01", label: "Copy 1", status: "in" },
      { barcode: "CS-0051-02", label: "Copy 2", status: "in" },
      { barcode: "CS-0051-03", label: "Copy 3", status: "out" },
    ],
  },
  {
    slug: "things-fall-apart",
    title: "Things Fall Apart",
    authors: "Chinua Achebe",
    category: "Literature",
    format: "Print book",
    shelf: "LIT 823.9",
    branch: "Main Library",
    loanPeriodDays: 14,
    coverColor: "#b45309",
    copies: [
      { barcode: "LIT-8239-01", label: "Copy 1", status: "out" },
      { barcode: "LIT-8239-02", label: "Copy 2", status: "in" },
    ],
  },
] as const;

export const activeLoans = [
  { book: "clean-code", barcode: "CS-0051-03", member: "10987654", borrowedOn: "2026-11-17", dueDate: "2026-12-01" },
  { book: "database-system-concepts", barcode: "CS-0574-01", member: "10987654", borrowedOn: "2026-12-01", dueDate: "2026-12-15" },
  { book: "things-fall-apart", barcode: "LIT-8239-01", member: "10987654", borrowedOn: "2026-12-06", dueDate: "2026-12-20" },
  { book: "introduction-to-algorithms", barcode: "CS-0513-01", member: "10987657", borrowedOn: "2026-11-01", dueDate: "2026-11-15" },
  { book: "introduction-to-algorithms", barcode: "CS-0513-02", member: "10987655", borrowedOn: "2026-11-18", dueDate: "2026-12-02" },
  { book: "the-pragmatic-programmer", barcode: "CS-0050-02", member: "10987658", borrowedOn: "2026-11-07", dueDate: "2026-11-21" },
  { book: "operating-system-concepts", barcode: "CS-0543-02", member: "10987656", borrowedOn: "2026-11-24", dueDate: "2026-12-08" },
];

export const pastLoans = [
  { book: "introduction-to-algorithms", barcode: "CS-0513-01", member: "10987654", borrowedOn: "2026-10-02", dueDate: "2026-10-16", returnedOn: "2026-10-14", fine: 0, finePaid: true },
  { book: "the-pragmatic-programmer", barcode: "CS-0050-01", member: "10987654", borrowedOn: "2026-09-09", dueDate: "2026-09-23", returnedOn: "2026-09-26", fine: 3, finePaid: true },
];

export const reservations = [
  { book: "operating-system-concepts", member: "10987654", placedOn: "2026-11-10", status: "ready", holdUntil: "2026-11-27" },
  { book: "introduction-to-algorithms", member: "10987654", placedOn: "2026-11-20", status: "waiting" },
  { book: "operating-system-concepts", member: "10987655", placedOn: "2026-11-21", status: "waiting" },
] as const;

export const transactions = [
  { member: "10987654", book: "clean-code", action: "Borrowed", time: "2026-11-24T10:42:00Z" },
  { member: "10987655", book: "things-fall-apart", action: "Returned", time: "2026-11-24T10:15:00Z" },
  { member: "10987656", book: "operating-system-concepts", action: "Borrowed", time: "2026-11-24T09:58:00Z" },
  { member: "10987657", book: "database-system-concepts", action: "Returned", time: "2026-11-24T09:30:00Z" },
] as const;

export const feedback = [
  { member: "10987654", type: "feedback", subject: "Renewing is easy", message: "I renewed Clean Code in two clicks. Please add email reminders before the due date.", rating: 5 },
  { member: "10987655", type: "question", subject: "How many books can I borrow?", message: "Is the limit 5 books for every student, or does it change for final-year students?" },
] as const;
