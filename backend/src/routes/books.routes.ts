import { Router } from "express";
import { Book, Loan, Reservation } from "../models/index.js";
import { HttpError } from "../errors/HttpError.js";

function summarizeCopies(
  copies: Array<{ barcode: string; label: string; status: "in" | "out" | "held" }>
) {
  const total = copies.length;
  const available = copies.filter((c) => c.status === "in").length;
  const held = copies.filter((c) => c.status === "held").length;
  const onLoan = copies.filter((c) => c.status === "out").length;
  return { total, available, held, onLoan };
}

export function createBooksRouter() {
  const router = Router();

  // GET /api/books?q=&category=&format=
  router.get("/books", async (req, res, next) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
      const format = typeof req.query.format === "string" ? req.query.format.trim() : "";

      const filter: Record<string, unknown> = {};
      if (category) filter.category = category;
      if (format === "Print book" || format === "E-book") filter.format = format;

      if (q) {
        const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [{ title: regex }, { authors: regex }, { slug: regex }];
      }

      const books = await Book.find(filter).sort({ title: 1 }).lean();
      const bookIds = books.map((b) => b._id);

      const holdCounts = await Reservation.aggregate<{ _id: unknown; count: number }>([
        { $match: { book: { $in: bookIds }, status: { $in: ["waiting", "ready"] } } },
        { $group: { _id: "$book", count: { $sum: 1 } } },
      ]);
      const holdsByBook = new Map(holdCounts.map((h) => [String(h._id), h.count]));

      const data = books.map((book) => ({
        ...book,
        availability: {
          ...summarizeCopies(book.copies ?? []),
          holds: holdsByBook.get(String(book._id)) ?? 0,
        },
      }));

      res.json({ data });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/books/:slug
  router.get("/books/:slug", async (req, res, next) => {
    try {
      const slug = req.params.slug?.trim().toLowerCase();
      if (!slug) throw new HttpError(400, "Book slug is required.");

      const book = await Book.findOne({ slug }).lean();
      if (!book) throw new HttpError(404, "Book not found.");

      const [activeHolds, nextDueLoan] = await Promise.all([
        Reservation.countDocuments({
          book: book._id,
          status: { $in: ["waiting", "ready"] },
        }),
        Loan.findOne({
          book: book._id,
          returnedOn: { $exists: false },
          dueDate: { $gte: new Date() },
        })
          .sort({ dueDate: 1 })
          .select("dueDate")
          .lean(),
      ]);

      res.json({
        data: {
          ...book,
          availability: {
            ...summarizeCopies(book.copies ?? []),
            holds: activeHolds,
            nextDueDate: nextDueLoan?.dueDate ?? null,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}