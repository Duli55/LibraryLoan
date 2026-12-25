import "dotenv/config";
import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db";
import { Member, Book, Loan, Reservation, Transaction, Feedback, Settings } from "../models";
import { DEFAULT_SETTINGS } from "../models/Settings";
import * as data from "./data";

function lookup(map: Map<string, Types.ObjectId>, key: string, kind: string): Types.ObjectId {
  const id = map.get(key);
  if (!id) throw new Error(`Seed data refers to unknown ${kind}: ${key}`);
  return id;
}

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  console.log("Clearing old data...");
  await Promise.all([
    Member.deleteMany({}),
    Book.deleteMany({}),
    Loan.deleteMany({}),
    Reservation.deleteMany({}),
    Transaction.deleteMany({}),
    Feedback.deleteMany({}),
    Settings.deleteMany({}),
  ]);

  await Promise.all([Member.syncIndexes(), Book.syncIndexes(), Loan.syncIndexes()]);

  const password = await bcrypt.hash(data.DEFAULT_PASSWORD, 10);
  const members = await Member.insertMany(data.members.map((m) => ({ ...m, password })));
  const books = await Book.insertMany(data.books);

  const memberIds = new Map(members.map((m) => [m.memberId, m._id]));
  const bookIds = new Map(books.map((b) => [b.slug, b._id]));
  const member = (key: string) => lookup(memberIds, key, "member");
  const book = (key: string) => lookup(bookIds, key, "book");

  const loans = await Loan.insertMany(
    [...data.activeLoans, ...data.pastLoans].map((l) => ({
      ...l,
      book: book(l.book),
      member: member(l.member),
    }))
  );

  const reservations = await Reservation.insertMany(
    data.reservations.map((r) => ({ ...r, book: book(r.book), member: member(r.member) }))
  );

  const transactions = await Transaction.insertMany(
    data.transactions.map((t) => ({
      member: member(t.member),
      book: book(t.book),
      action: t.action,
      createdAt: new Date(t.time),
    }))
  );

  const feedback = await Feedback.insertMany(
    data.feedback.map((f) => ({ ...f, member: member(f.member) }))
  );

  await Settings.create(DEFAULT_SETTINGS);

  console.log("Seed complete:");
  console.table({
    members: members.length,
    books: books.length,
    loans: loans.length,
    reservations: reservations.length,
    transactions: transactions.length,
    feedback: feedback.length,
  });
  console.log(`Every member's password is "${data.DEFAULT_PASSWORD}"`);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
