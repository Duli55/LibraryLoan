import mongoose, { Types } from "mongoose";
import { Book, Feedback, Loan, Member, Reservation, Transaction } from "../models/index.js";
import { getLibrarySettings } from "../config/settings.js";
import { HttpError } from "../errors/HttpError.js";

const DAY_MS = 86_400_000;

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

function daysOverdue(dueDate: Date, now: Date): number {
  const diffDays = Math.floor((now.getTime() - dueDate.getTime()) / DAY_MS);
  return diffDays > 0 ? diffDays : 0;
}

function assertObjectId(id: string, label: string): Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, `Invalid ${label} id.`);
  }
  return new Types.ObjectId(id);
}

async function runCheckout(
  memberId: Types.ObjectId,
  bookId: Types.ObjectId,
  barcode?: string,
  reservationId?: Types.ObjectId
) {
  const settings = await getLibrarySettings();
  const session = await mongoose.startSession();
  try {
    let result: { loan: unknown; dueDate: Date } | undefined;

    await session.withTransaction(async () => {
      const [member, book] = await Promise.all([
        Member.findById(memberId).session(session),
        Book.findById(bookId).session(session),
      ]);
      if (!member) throw new HttpError(404, "Member not found.");
      if (!book) throw new HttpError(404, "Book not found.");
      if (member.suspended) {
        throw new HttpError(403, `${member.name}'s account is suspended. See the admin.`);
      }

      const activeLoans = await Loan.countDocuments({
        member: member._id,
        returnedOn: { $exists: false },
      }).session(session);
      if (activeLoans >= settings.maxLoans) {
        throw new HttpError(409, `${member.name} already has ${settings.maxLoans} active loans.`);
      }

      const duplicate = await Loan.findOne({
        member: member._id,
        book: book._id,
        returnedOn: { $exists: false },
      }).session(session);
      if (duplicate) {
        throw new HttpError(409, `${member.name} already has this book.`);
      }

      const normalizedCode = barcode?.trim().toUpperCase();
      const copyIndex = book.copies.findIndex((c) => {
        if (normalizedCode) return c.barcode.toUpperCase() === normalizedCode;
        return c.status === "in";
      });

      if (copyIndex === -1) {
        throw new HttpError(409, "No available copy matches that request.");
      }

      const targetCopy = book.copies[copyIndex];
      if (targetCopy.status === "out") {
        throw new HttpError(409, `${targetCopy.label} is already on loan.`);
      }

      if (targetCopy.status === "held") {
        const readyHold = await Reservation.findOne({
          book: book._id,
          status: "ready",
        })
          .sort({ placedOn: 1 })
          .session(session);
        if (readyHold && !readyHold.member.equals(member._id)) {
          throw new HttpError(409, `${targetCopy.label} is on hold for another member.`);
        }
      }

      targetCopy.status = "out";
      await book.save({ session });

      const now = new Date();
      const loanDays = book.loanPeriodDays ?? settings.defaultLoanDays;
      const dueDate = addDays(now, loanDays);

      const [loan] = await Loan.create(
        [
          {
            book: book._id,
            member: member._id,
            barcode: targetCopy.barcode,
            borrowedOn: now,
            dueDate,
            renewals: 0,
            fine: 0,
            finePaid: false,
          },
        ],
        { session }
      );

      if (reservationId) {
        await Reservation.findOneAndUpdate(
          { _id: reservationId, member: member._id, book: book._id },
          { status: "collected" },
          { session }
        );
      } else {
        await Reservation.deleteMany({
          member: member._id,
          book: book._id,
          status: { $in: ["waiting", "ready"] },
        }).session(session);
      }

      await Transaction.create(
        [
          {
            member: member._id,
            book: book._id,
            barcode: targetCopy.barcode,
            action: "Borrowed",
          },
        ],
        { session }
      );

      result = { loan, dueDate };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

export async function borrowBook(memberIdRaw: string, bookIdRaw: string) {
  const memberId = assertObjectId(memberIdRaw, "member");
  const bookId = assertObjectId(bookIdRaw, "book");
  return runCheckout(memberId, bookId);
}

export async function issueCopy(libraryId: string, barcodeRaw: string) {
  const member = await Member.findOne({ memberId: libraryId.trim() });
  if (!member || member.role === "librarian") {
    throw new HttpError(404, "Enter a valid member library ID.");
  }
  const memberId = member._id;
  const code = barcodeRaw.trim().toUpperCase();
  if (!code) throw new HttpError(400, "Barcode is required.");

  const book = await Book.findOne({ "copies.barcode": new RegExp(`^${escapeRegex(code)}$`, "i") });
  if (!book) throw new HttpError(404, "No item matches that barcode.");

  return runCheckout(memberId, book._id, code);
}

export async function renewLoan(
  loanIdRaw: string,
  requester: { id: string; role: "student" | "staff" | "librarian" | "admin" }
) {
  const loanId = assertObjectId(loanIdRaw, "loan");
  const settings = await getLibrarySettings();
  const session = await mongoose.startSession();

  try {
    let updatedLoan: unknown;

    await session.withTransaction(async () => {
      const loan = await Loan.findById(loanId).session(session);
      if (!loan) throw new HttpError(404, "Loan not found.");
      if (loan.returnedOn) throw new HttpError(409, "Returned loans cannot be renewed.");

      const isLibrarian = requester.role === "librarian";
      if (!isLibrarian && loan.member.toString() !== requester.id) {
        throw new HttpError(403, "Forbidden.");
      }

      const now = new Date();
      if (loan.dueDate < now) {
        throw new HttpError(409, "Overdue items must be returned, not renewed.");
      }

      const [member, book] = await Promise.all([
        Member.findById(loan.member).session(session),
        Book.findById(loan.book).session(session),
      ]);
      if (!member || !book) throw new HttpError(404, "Member or book not found.");
      if (member.renewalsLeft <= 0) {
        throw new HttpError(409, "No renewals left this semester.");
      }

      const competingHold = await Reservation.exists({
        book: loan.book,
        member: { $ne: loan.member },
        status: { $in: ["waiting", "ready"] },
      }).session(session);
      if (competingHold) {
        throw new HttpError(409, "Someone has reserved this book, so it cannot be renewed.");
      }

      const loanDays = book.loanPeriodDays ?? settings.defaultLoanDays;
      loan.dueDate = addDays(loan.dueDate, loanDays);
      loan.renewals += 1;
      member.renewalsLeft -= 1;

      await Promise.all([loan.save({ session }), member.save({ session })]);
      updatedLoan = loan;
    });

    return updatedLoan;
  } finally {
    await session.endSession();
  }
}

export async function returnCopy(barcodeRaw: string) {
  const code = barcodeRaw.trim().toUpperCase();
  if (!code) throw new HttpError(400, "Barcode is required.");

  const settings = await getLibrarySettings();
  const session = await mongoose.startSession();
  try {
    let summary: { loan: unknown; fine: number; promotedReservation: unknown } | undefined;

    await session.withTransaction(async () => {
      const loan = await Loan.findOne({
        barcode: new RegExp(`^${escapeRegex(code)}$`, "i"),
        returnedOn: { $exists: false },
      }).session(session);
      if (!loan) throw new HttpError(404, "That item is not on loan.");

      const book = await Book.findById(loan.book).session(session);
      if (!book) throw new HttpError(404, "Book not found.");

      const now = new Date();
      const fine = daysOverdue(loan.dueDate, now) * settings.dailyFine;
      loan.returnedOn = now;
      loan.fine = fine;
      loan.finePaid = fine === 0;
      await loan.save({ session });

      const nextInLine = await Reservation.findOne({
        book: book._id,
        status: "waiting",
      })
        .sort({ placedOn: 1 })
        .session(session);

      const copy = book.copies.find((c) => c.barcode.toUpperCase() === code);
      if (copy) {
        copy.status = nextInLine ? "held" : "in";
        await book.save({ session });
      }

      if (nextInLine) {
        nextInLine.status = "ready";
        nextInLine.holdUntil = addDays(now, settings.holdDays);
        await nextInLine.save({ session });
      }

      await Transaction.create(
        [
          {
            member: loan.member,
            book: book._id,
            barcode: loan.barcode,
            action: "Returned",
          },
        ],
        { session }
      );

      summary = { loan, fine, promotedReservation: nextInLine };
    });

    return summary;
  } finally {
    await session.endSession();
  }
}

export async function createReservation(memberIdRaw: string, bookIdRaw: string) {
  const memberId = assertObjectId(memberIdRaw, "member");
  const bookId = assertObjectId(bookIdRaw, "book");

  const [member, book] = await Promise.all([Member.findById(memberId), Book.findById(bookId)]);
  if (!member) throw new HttpError(404, "Member not found.");
  if (!book) throw new HttpError(404, "Book not found.");

  const [existingHold, activeLoan] = await Promise.all([
    Reservation.findOne({
      member: memberId,
      book: bookId,
      status: { $in: ["waiting", "ready"] },
    }),
    Loan.findOne({
      member: memberId,
      book: bookId,
      returnedOn: { $exists: false },
    }),
  ]);

  if (existingHold) throw new HttpError(409, "You already reserved this book.");
  if (activeLoan) throw new HttpError(409, "You already have this book.");

  return Reservation.create({
    member: memberId,
    book: bookId,
    placedOn: new Date(),
    status: "waiting",
  });
}

export async function cancelReservation(
  reservationIdRaw: string,
  requester: { id: string; role: "student" | "staff" | "librarian" | "admin" }
) {
  const reservationId = assertObjectId(reservationIdRaw, "reservation");
  const session = await mongoose.startSession();

  try {
    let cancelled: unknown;

    await session.withTransaction(async () => {
      const reservation = await Reservation.findById(reservationId).session(session);
      if (!reservation) throw new HttpError(404, "Reservation not found.");

      const isLibrarian = requester.role === "librarian";
      if (!isLibrarian && reservation.member.toString() !== requester.id) {
        throw new HttpError(403, "Forbidden.");
      }

      if (reservation.status === "ready") {
        const book = await Book.findById(reservation.book).session(session);
        const heldCopy = book?.copies.find((c) => c.status === "held");
        if (book && heldCopy) {
          heldCopy.status = "in";
          await book.save({ session });
        }
      }

      reservation.status = "cancelled";
      await reservation.save({ session });
      cancelled = reservation;
    });

    return cancelled;
  } finally {
    await session.endSession();
  }
}

export async function pickUpReservation(reservationIdRaw: string) {
  const reservationId = assertObjectId(reservationIdRaw, "reservation");
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) throw new HttpError(404, "Reservation not found.");
  if (reservation.status !== "ready") {
    throw new HttpError(409, "This reservation is not ready yet.");
  }

  const book = await Book.findById(reservation.book);
  const heldCopy = book?.copies.find((c) => c.status === "held");
  if (!book || !heldCopy) {
    throw new HttpError(409, "No held copy available for pickup.");
  }

  return runCheckout(reservation.member, book._id, heldCopy.barcode, reservation._id);
}

export async function submitFeedback(input: {
  memberId?: string;
  type?: "feedback" | "bug" | "question";
  subject?: string;
  message?: string;
  rating?: number;
}) {
  if (!input.subject?.trim() || !input.message?.trim()) {
    throw new HttpError(400, "Subject and message are required.");
  }

  const doc: Record<string, unknown> = {
    type: input.type ?? "feedback",
    subject: input.subject.trim(),
    message: input.message.trim(),
    rating: input.rating,
    status: "new",
  };

  if (input.memberId) {
    doc.member = assertObjectId(input.memberId, "member");
  }

  return Feedback.create(doc);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}