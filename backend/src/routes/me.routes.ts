import { Router, type RequestHandler } from "express";
import mongoose from "mongoose";
import { Loan, Member, Reservation } from "../models/index.js";
import { HttpError } from "../errors/HttpError.js";
import { getSettings } from "../services/admin.service.js";
import type { AuthUser } from "./loans.routes.js";

type BookLite = { _id: mongoose.Types.ObjectId; slug: string; title: string; authors: string; coverColor?: string } | null;

/**
 * The signed-in member's own data for Dashboard, My Loans, Reservations and Fines.
 * Mounted in app.ts as app.use("/api/me", requireAuth, createMeRouter()).
 *
 *   GET /me/summary   active loans, past loans (with fines), reservations (with queue position),
 *                     renewals left and the daily fine rate
 */
export function createMeRouter() {
  const router = Router();

  const summary: RequestHandler = async (req, res, next) => {
    try {
      const user = (req as typeof req & { user?: AuthUser }).user;
      if (!user) throw new HttpError(401, "Please sign in first.");
      const memberId = new mongoose.Types.ObjectId(user.id);

      const [member, loans, reservations, settings] = await Promise.all([
        Member.findById(memberId, "renewalsLeft").lean(),
        Loan.find({ member: memberId })
          .populate<{ book: BookLite }>("book", "slug title authors coverColor")
          .sort({ dueDate: 1 })
          .lean(),
        Reservation.find({ member: memberId, status: { $in: ["waiting", "ready"] } })
          .populate<{ book: BookLite }>("book", "slug title authors coverColor")
          .sort({ placedOn: 1 })
          .lean(),
        getSettings(),
      ]);
      if (!member) throw new HttpError(401, "Account not found. Please sign in again.");

      // Queue position for waiting reservations: 1 = next in line for that book.
      const positions = await Promise.all(
        reservations.map((r) =>
          r.status === "waiting" && r.book
            ? Reservation.countDocuments({ book: r.book._id, status: "waiting", placedOn: { $lte: r.placedOn } })
            : Promise.resolve(0)
        )
      );

      const book = (b: BookLite) =>
        b ? { slug: b.slug, title: b.title, authors: b.authors, coverColor: b.coverColor ?? "#0f4c5c" } : null;

      res.json({
        data: {
          renewalsLeft: member.renewalsLeft,
          dailyFine: settings.dailyFine,
          loans: loans
            .filter((l) => !l.returnedOn)
            .map((l) => ({ id: String(l._id), book: book(l.book), barcode: l.barcode, borrowedOn: l.borrowedOn, dueDate: l.dueDate })),
          history: loans
            .filter((l) => l.returnedOn)
            .sort((a, b) => (b.returnedOn!.getTime() - a.returnedOn!.getTime()))
            .map((l) => ({
              id: String(l._id),
              book: book(l.book),
              borrowedOn: l.borrowedOn,
              returnedOn: l.returnedOn,
              fine: l.fine,
              finePaid: l.finePaid,
            })),
          reservations: reservations.map((r, i) => ({
            id: String(r._id),
            book: book(r.book),
            placedOn: r.placedOn,
            status: r.status,
            holdUntil: r.holdUntil ?? null,
            position: positions[i],
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  };

  router.get("/summary", summary);
  return router;
}
