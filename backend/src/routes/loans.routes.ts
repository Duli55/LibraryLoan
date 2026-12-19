import { Router, type RequestHandler } from "express";
import {
  borrowBook,
  cancelReservation,
  createReservation,
  issueCopy,
  pickUpReservation,
  renewLoan,
  returnCopy,
  submitFeedback,
} from "../services/loans.service.js";
import { HttpError } from "../errors/HttpError.js";

export type MemberRole = "student" | "staff" | "librarian" | "admin";

export interface AuthUser {
  id: string;
  role: MemberRole;
}

export function createLoansRouter(
  requireAuth: RequestHandler,
  requireRole: (...roles: MemberRole[]) => RequestHandler
) {
  const router = Router();

  const getUser = (req: Express.Request): AuthUser => {
    const user = (req as Express.Request & { user?: AuthUser }).user;
    if (!user) throw new HttpError(401, "Unauthorized.");
    return user;
  };

  router.post("/loans/borrow", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const { bookId } = req.body as { bookId?: string };
      if (!bookId) throw new HttpError(400, "bookId is required.");
      const result = await borrowBook(user.id, bookId);
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post("/loans/:id/renew", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const loan = await renewLoan(String(req.params.id), user);
      res.json({ data: loan });
    } catch (err) {
      next(err);
    }
  });

  router.post("/desk/issue", requireAuth, requireRole("librarian"), async (req, res, next) => {
    try {
      const { memberId, barcode } = req.body as { memberId?: string; barcode?: string };
      if (!memberId || !barcode) {
        throw new HttpError(400, "memberId and barcode are required.");
      }
      const result = await issueCopy(memberId, barcode);
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post("/desk/return", requireAuth, requireRole("librarian"), async (req, res, next) => {
    try {
      const { barcode } = req.body as { barcode?: string };
      if (!barcode) throw new HttpError(400, "barcode is required.");
      const result = await returnCopy(barcode);
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post("/reservations", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const { bookId } = req.body as { bookId?: string };
      if (!bookId) throw new HttpError(400, "bookId is required.");
      const reservation = await createReservation(user.id, bookId);
      res.status(201).json({ data: reservation });
    } catch (err) {
      next(err);
    }
  });

  router.post("/reservations/:id/cancel", requireAuth, async (req, res, next) => {
    try {
      const user = getUser(req);
      const reservation = await cancelReservation(String(req.params.id), user);
      res.json({ data: reservation });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    "/reservations/:id/pickup",
    requireAuth,
    requireRole("librarian"),
    async (req, res, next) => {
      try {
        const result = await pickUpReservation(String(req.params.id));
        res.status(201).json({ data: result });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post("/feedback", async (req, res, next) => {
    try {
      const user = (req as Express.Request & { user?: AuthUser }).user;
      const body = req.body as {
        type?: "feedback" | "bug" | "question";
        subject?: string;
        message?: string;
        rating?: number;
      };
      const doc = await submitFeedback({ ...body, memberId: user?.id });
      res.status(201).json({ data: doc });
    } catch (err) {
      next(err);
    }
  });

  return router;
}