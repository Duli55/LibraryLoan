import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Book, Loan, Member, Settings, Transaction } from "../models/index.js";
import { HttpError } from "../errors/HttpError.js";
import { DEFAULT_SETTINGS, type ISettings } from "../models/Settings.js";
import {
  baseOf,
  barcodePrefix,
  isText,
  makeCopies,
  nextBookNumber,
  slugify,
  validateSettings,
} from "../utils/admin.helpers.js";

const DAY_MS = 86_400_000;
const ROLES = ["student", "staff", "librarian", "admin"] as const;
type Role = (typeof ROLES)[number];

const money = (n: number) => Math.round(n * 100) / 100;
const daysLate = (due: Date, now: Date) => Math.max(0, Math.floor((now.getTime() - due.getTime()) / DAY_MS));
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type MemberDoc = {
  _id: unknown;
  memberId: string;
  name: string;
  email: string;
  role: string;
  renewalsLeft: number;
  suspended?: boolean;
};

function adminMember(m: MemberDoc, activeLoans = 0, finesOwed = 0) {
  return {
    id: String(m._id),
    memberId: m.memberId,
    name: m.name,
    email: m.email,
    role: m.role,
    renewalsLeft: m.renewalsLeft,
    suspended: Boolean(m.suspended),
    activeLoans,
    finesOwed: money(finesOwed),
  };
}

/* ---------- overview ---------- */

export async function getOverview() {
  const now = new Date();
  const [roleCounts, suspended, books, activeLoans, overdueLoans, fines] = await Promise.all([
    Member.aggregate<{ _id: Role; count: number }>([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Member.countDocuments({ suspended: true }),
    Book.find({}, "copies.status").lean(),
    Loan.countDocuments({ returnedOn: { $exists: false } }),
    Loan.countDocuments({ returnedOn: { $exists: false }, dueDate: { $lt: now } }),
    Loan.aggregate<{ _id: null; total: number; count: number }>([
      { $match: { fine: { $gt: 0 }, finePaid: false } },
      { $group: { _id: null, total: { $sum: "$fine" }, count: { $sum: 1 } } },
    ]),
  ]);

  const members = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
  for (const row of roleCounts) if (row._id in members) members[row._id] = row.count;

  const copies = { total: 0, in: 0, out: 0, held: 0 };
  for (const book of books) {
    for (const copy of book.copies) {
      copies.total += 1;
      copies[copy.status] += 1;
    }
  }

  const [recent, byCategory, settings] = await Promise.all([
    Transaction.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate<{ member: { name: string } | null }>("member", "name")
      .populate<{ book: { title: string } | null }>("book", "title")
      .lean(),
    loansByCategory(),
    getSettings(),
  ]);

  return {
    members,
    suspended,
    books: books.length,
    copies,
    activeLoans,
    overdueLoans,
    unpaidFines: { count: fines[0]?.count ?? 0, total: money(fines[0]?.total ?? 0) },
    byCategory,
    settings,
    recent: recent.map((t) => ({
      id: String(t._id),
      member: t.member?.name ?? "Unknown",
      title: t.book?.title ?? "Unknown",
      action: t.action,
      at: t.createdAt,
    })),
  };
}

/** Loans (current and past) per book category, since `since` or all time. */
async function loansByCategory(since?: Date) {
  return Loan.aggregate<{ category: string; loans: number }>([
    ...(since ? [{ $match: { borrowedOn: { $gte: since } } }] : []),
    { $lookup: { from: "books", localField: "book", foreignField: "_id", as: "book" } },
    { $unwind: "$book" },
    { $group: { _id: "$book.category", loans: { $sum: 1 } } },
    { $project: { _id: 0, category: "$_id", loans: 1 } },
    { $sort: { loans: -1 } },
  ]);
}

/* ---------- members & staff ---------- */

export async function listMembers(filter: { role?: string; q?: string; suspended?: string }) {
  const query: Record<string, unknown> = {};
  if (filter.role) {
    if (!ROLES.includes(filter.role as Role)) throw new HttpError(400, "Unknown role.");
    query.role = filter.role;
  }
  if (filter.suspended === "true") query.suspended = true;
  if (isText(filter.q)) {
    const pattern = new RegExp(escapeRegex(filter.q.trim()), "i");
    query.$or = [{ memberId: pattern }, { name: pattern }, { email: pattern }];
  }

  const members = await Member.find(query).sort({ role: 1, name: 1 }).lean();
  const counts = await Loan.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: { returnedOn: { $exists: false }, member: { $in: members.map((m) => m._id) } } },
    { $group: { _id: "$member", count: { $sum: 1 } } },
  ]);
  const loansBy = new Map(counts.map((c) => [String(c._id), c.count]));

  const now = new Date();
  const { dailyFine } = await getSettings();
  const [unpaid, overdue] = await Promise.all([
    Loan.find({ member: { $in: members.map((m) => m._id) }, fine: { $gt: 0 }, finePaid: false }, "member fine").lean(),
    Loan.find({ member: { $in: members.map((m) => m._id) }, returnedOn: { $exists: false }, dueDate: { $lt: now } }, "member dueDate").lean(),
  ]);
  const owed = new Map<string, number>();
  const add = (id: unknown, amount: number) => owed.set(String(id), (owed.get(String(id)) ?? 0) + amount);
  for (const l of unpaid) add(l.member, l.fine);
  for (const l of overdue) add(l.member, daysLate(l.dueDate, now) * dailyFine);

  return members.map((m) => adminMember(m, loansBy.get(String(m._id)) ?? 0, owed.get(String(m._id)) ?? 0));
}

/** Suspend or restore an account by its library ID. Admins can't be suspended here. */
export async function setSuspended(libraryId: string, suspended: unknown) {
  if (typeof suspended !== "boolean") throw new HttpError(400, "Send suspended as true or false.");
  const member = await Member.findOne({ memberId: libraryId.trim() });
  if (!member) throw new HttpError(404, "No member has that library ID.");
  if (member.role === "admin") throw new HttpError(403, "Admin accounts can't be suspended.");
  member.suspended = suspended;
  await member.save();
  return adminMember(member);
}

/** Next free staff ID: L0001, L0002, … */
async function nextStaffId() {
  const staff = await Member.find({ memberId: /^L\d+$/ }, "memberId").lean();
  const max = Math.max(0, ...staff.map((m) => Number(m.memberId.slice(1))));
  return `L${String(max + 1).padStart(4, "0")}`;
}

/** Create a librarian account. The staff ID is generated when none is given. */
export async function addLibrarian(input: { memberId?: unknown; name?: unknown; email?: unknown; password?: unknown }) {
  const { name, email, password } = input;
  if (!isText(name) || !isText(email) || typeof password !== "string") {
    throw new HttpError(400, "Name, email and password are required.");
  }
  const memberId = isText(input.memberId) ? input.memberId : await nextStaffId();
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new HttpError(400, "Enter a valid email address.");

  const exists = await Member.exists({
    $or: [{ memberId: memberId.trim() }, { email: email.trim().toLowerCase() }],
  });
  if (exists) throw new HttpError(409, "An account with that ID or email already exists.");

  const member = await Member.create({
    memberId: memberId.trim(),
    name: name.trim(),
    email: email.trim(),
    password: await bcrypt.hash(password, 10),
    role: "librarian",
    renewalsLeft: 0,
  });
  return adminMember(member);
}

/* ---------- books & copies ---------- */

export async function listBooks() {
  const books = await Book.find({}).sort({ title: 1 }).lean();
  return books.map((b) => ({
    id: String(b._id),
    slug: b.slug,
    title: b.title,
    authors: b.authors,
    category: b.category,
    format: b.format,
    shelf: b.shelf,
    branch: b.branch,
    loanPeriodDays: b.loanPeriodDays,
    coverColor: b.coverColor,
    copies: {
      total: b.copies.length,
      in: b.copies.filter((c) => c.status === "in").length,
      out: b.copies.filter((c) => c.status === "out").length,
      held: b.copies.filter((c) => c.status === "held").length,
    },
  }));
}

export async function addBook(input: Record<string, unknown>) {
  const { title, authors, category, format, shelf, branch, coverColor } = input;
  if (!isText(title) || !isText(authors) || !isText(category)) {
    throw new HttpError(400, "Title, authors and category are required.");
  }
  if (format !== undefined && format !== "Print book" && format !== "E-book") {
    throw new HttpError(400, "Format must be “Print book” or “E-book”.");
  }
  const settings = await getSettings();
  const loanPeriodDays = input.loanPeriodDays === undefined ? settings.loanPeriodDays : Number(input.loanPeriodDays);
  if (!Number.isInteger(loanPeriodDays) || loanPeriodDays < 1 || loanPeriodDays > 90) {
    throw new HttpError(400, "Loan period must be between 1 and 90 days.");
  }
  const copyCount = input.copies === undefined ? 1 : Number(input.copies);

  // Unique slug: "clean-code", then "clean-code-2", …
  const baseSlug = slugify(title) || "book";
  let slug = baseSlug;
  for (let n = 2; await Book.exists({ slug }); n++) slug = `${baseSlug}-${n}`;

  const all = await Book.find({}, "copies.barcode").lean();
  const number = nextBookNumber(all.flatMap((b) => b.copies.map((c) => c.barcode)));
  const base = `${barcodePrefix(category)}-${String(number).padStart(4, "0")}`;

  const book = await Book.create({
    slug,
    title: title.trim(),
    authors: authors.trim(),
    category: category.trim(),
    format: format ?? "Print book",
    shelf: isText(shelf) ? shelf.trim() : undefined,
    branch: isText(branch) ? branch.trim() : undefined,
    loanPeriodDays,
    coverColor: isText(coverColor) && /^#[0-9a-f]{6}$/i.test(coverColor) ? coverColor : undefined,
    copies: makeCopies(base, 0, copyCount),
  });
  return book;
}

export async function addCopies(slug: string, countRaw: unknown) {
  const book = await Book.findOne({ slug: slug.toLowerCase() });
  if (!book) throw new HttpError(404, "Book not found.");

  let base = book.copies.length ? baseOf(book.copies[0].barcode) : null;
  if (!base) {
    const all = await Book.find({}, "copies.barcode").lean();
    const number = nextBookNumber(all.flatMap((b) => b.copies.map((c) => c.barcode)));
    base = `${barcodePrefix(book.category)}-${String(number).padStart(4, "0")}`;
  }

  const added = makeCopies(base, book.copies.length, Number(countRaw));
  book.copies.push(...added);
  await book.save();
  return { book, added };
}

/* ---------- fines ---------- */

export async function listFines(status = "unpaid") {
  if (!["unpaid", "paid", "all"].includes(status)) throw new HttpError(400, "Status must be unpaid, paid or all.");
  const query: Record<string, unknown> = { fine: { $gt: 0 } };
  if (status !== "all") query.finePaid = status === "paid";
  return Loan.find(query)
    .populate("book", "slug title authors")
    .populate("member", "memberId name email role")
    .sort({ returnedOn: -1 })
    .lean();
}

/** Everything the Fines page shows: unpaid fines, fines building up on overdue loans, and totals. */
export async function getFinesSummary() {
  const now = new Date();
  const { dailyFine } = await getSettings();
  const [charged, overdue] = await Promise.all([
    Loan.find({ fine: { $gt: 0 } })
      .populate<{ member: { name: string } | null }>("member", "name")
      .populate<{ book: { title: string } | null }>("book", "title")
      .sort({ returnedOn: -1 })
      .lean(),
    Loan.find({ returnedOn: { $exists: false }, dueDate: { $lt: now } })
      .populate<{ member: { name: string } | null }>("member", "name")
      .populate<{ book: { title: string } | null }>("book", "title")
      .sort({ dueDate: 1 })
      .lean(),
  ]);

  const unpaid = charged
    .filter((l) => !l.finePaid)
    .map((l) => ({
      id: String(l._id),
      member: l.member?.name ?? "Unknown",
      title: l.book?.title ?? "Unknown",
      returnedOn: l.returnedOn ?? null,
      amount: money(l.fine),
    }));
  const overdueRows = overdue.map((l) => {
    const late = daysLate(l.dueDate, now);
    return {
      id: String(l._id),
      member: l.member?.name ?? "Unknown",
      title: l.book?.title ?? "Unknown",
      dueDate: l.dueDate,
      daysLate: late,
      fine: money(late * dailyFine),
    };
  });
  const sum = (ns: number[]) => money(ns.reduce((a, b) => a + b, 0));

  return {
    dailyFine,
    totals: {
      unpaid: sum(unpaid.map((r) => r.amount)),
      accruing: sum(overdueRows.map((r) => r.fine)),
      collected: sum(charged.filter((l) => l.finePaid).map((l) => l.fine)),
    },
    unpaid,
    overdue: overdueRows,
  };
}

export async function markFinePaid(loanId: string) {
  if (!mongoose.isValidObjectId(loanId)) throw new HttpError(400, "Invalid loan id.");
  const loan = await Loan.findById(loanId);
  if (!loan) throw new HttpError(404, "Loan not found.");
  if (!loan.fine) throw new HttpError(400, "This loan has no fine.");
  if (loan.finePaid) throw new HttpError(409, "This fine is already paid.");
  loan.finePaid = true;
  await loan.save();
  return loan;
}

/* ---------- reports ---------- */

/** Reports for the last `days` days, or all time when days isn't given. */
export async function getReports(daysRaw: unknown) {
  let since: Date | undefined;
  if (daysRaw !== undefined && daysRaw !== "") {
    const days = Number(daysRaw);
    if (!Number.isInteger(days) || days < 1 || days > 365) throw new HttpError(400, "Days must be between 1 and 365.");
    since = new Date(Date.now() - days * DAY_MS);
  }
  const match = since ? [{ $match: { borrowedOn: { $gte: since } } }] : [];

  const [byCategory, topBooks, topMembers, byMemberType, fines, activity] = await Promise.all([
    loansByCategory(since),
    Loan.aggregate<{ slug: string; title: string; loans: number }>([
      ...match,
      { $group: { _id: "$book", loans: { $sum: 1 } } },
      { $sort: { loans: -1 } },
      { $limit: 5 },
      { $lookup: { from: "books", localField: "_id", foreignField: "_id", as: "book" } },
      { $unwind: "$book" },
      { $project: { _id: 0, slug: "$book.slug", title: "$book.title", loans: 1 } },
    ]),
    Loan.aggregate<{ memberId: string; name: string; loans: number }>([
      ...match,
      { $group: { _id: "$member", loans: { $sum: 1 } } },
      { $sort: { loans: -1 } },
      { $limit: 5 },
      { $lookup: { from: "members", localField: "_id", foreignField: "_id", as: "member" } },
      { $unwind: "$member" },
      { $project: { _id: 0, memberId: "$member.memberId", name: "$member.name", loans: 1 } },
    ]),
    Loan.aggregate<{ role: string; loans: number }>([
      ...match,
      { $lookup: { from: "members", localField: "member", foreignField: "_id", as: "member" } },
      { $unwind: "$member" },
      { $group: { _id: "$member.role", loans: { $sum: 1 } } },
      { $project: { _id: 0, role: "$_id", loans: 1 } },
      { $sort: { loans: -1 } },
    ]),
    Loan.aggregate<{ _id: boolean; total: number; count: number }>([
      ...match,
      { $match: { fine: { $gt: 0 } } },
      { $group: { _id: "$finePaid", total: { $sum: "$fine" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate<{ _id: string; count: number }>([
      ...(since ? [{ $match: { createdAt: { $gte: since } } }] : []),
      { $group: { _id: "$action", count: { $sum: 1 } } },
    ]),
  ]);

  const count = (action: string) => activity.find((a) => a._id === action)?.count ?? 0;
  const paid = fines.find((f) => f._id === true);
  const unpaid = fines.find((f) => f._id === false);
  return {
    days: since ? Number(daysRaw) : null,
    borrowed: count("Borrowed"),
    returned: count("Returned"),
    byCategory,
    topBooks,
    topMembers,
    byMemberType,
    fines: {
      collected: money(paid?.total ?? 0),
      unpaid: money(unpaid?.total ?? 0),
      lateReturns: (paid?.count ?? 0) + (unpaid?.count ?? 0),
    },
  };
}

/* ---------- settings ---------- */

export async function getSettings(): Promise<ISettings> {
  const doc = await Settings.findOne().lean();
  if (!doc) return { ...DEFAULT_SETTINGS };
  const { maxLoans, loanPeriodDays, dailyFine, renewalsPerSemester, holdDays } = doc;
  return { maxLoans, loanPeriodDays, dailyFine, renewalsPerSemester, holdDays };
}

export async function updateSettings(input: unknown): Promise<ISettings> {
  const next = validateSettings(input, await getSettings());
  await Settings.findOneAndUpdate({}, next, { upsert: true, runValidators: true });
  return next;
}
