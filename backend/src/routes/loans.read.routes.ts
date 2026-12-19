import { Router, type RequestHandler } from "express";
import mongoose from "mongoose";
import { Feedback, Loan, Reservation } from "../models/index.js";
import { HttpError } from "../errors/HttpError.js";
import type { AuthUser, MemberRole } from "./loans.routes.js";

export function createLoansReadRouter(
  requireAuth: RequestHandler,
  requireRole: (...roles: MemberRole[]) => RequestHandler
) {
  const router = Router();

  const getUser = (req: Express.Request): AuthUser => {
    const user = (req as Express.Request & { user?: AuthUser }).user;
    if (!user) throw new HttpError(401, "Unauthorized.");
    return user;
  };

  // Current user's active loans (or all active loans for librarians)
  router.get("/loans", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const filter: Record<string, unknown> = { returnedOn: { $exists: false } };
      if (user.role !== "librarian") {
        filter.member = new mongoose.Types.ObjectId(user.id);
      }
      const loans = await Loan.find(filter)
        .populate("book", "slug title authors format loanPeriodDays coverColor")
        .populate("member", "memberId name email role renewalsLeft")
        .sort({ dueDate: 1 });
      res.json({ data: loans });
    } catch (err) {
      next(err);
    }
  });

  // Current user's active reservations (waiting or ready)
  router.get("/reservations/me", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const reservations = await Reservation.find({
        member: new mongoose.Types.ObjectId(user.id),
        status: { $in: ["waiting", "ready"] },
      })
        .populate("book", "slug title authors coverColor")
        .sort({ placedOn: 1 });
      res.json({ data: reservations });
    } catch (err) {
      next(err);
    }
  });

  // Librarian desk: overdue loans queue
  router.get("/desk/overdue", requireAuth, requireRole("librarian"), async (_req, res, next) => {
    try {
      const overdue = await Loan.find({
        returnedOn: { $exists: false },
        dueDate: { $lt: new Date() },
      })
        .populate("book", "slug title authors")
        .populate("member", "memberId name email")
        .sort({ dueDate: 1 });
      res.json({ data: overdue });
    } catch (err) {
      next(err);
    }
  });

  // Feedback inbox for librarian / Help & Feedback screen
  router.get("/feedback", requireAuth, requireRole("librarian"), async (req, res, next) => {
    try {
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const filter: Record<string, unknown> = {};
      if (status && ["new", "read", "resolved"].includes(status)) {
        filter.status = status;
      }
      const items = await Feedback.find(filter)
        .populate("member", "memberId name email")
        .sort({ createdAt: -1 });
      res.json({ data: items });
    } catch (err) {
      next(err);
    }
  });

  return router;
}