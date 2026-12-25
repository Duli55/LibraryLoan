import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import mongoose from "mongoose";
import { HttpError } from "./errors/HttpError.js";
import { optionalAuth, requireAuth, requireRole } from "./middleware/auth.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { createBooksRouter } from "./routes/books.routes.js";
import { createLoansRouter } from "./routes/loans.routes.js";
import { createLoansReadRouter } from "./routes/loans.read.routes.js";
import { createAdminRouter } from "./routes/admin.routes.js";
import { createMeRouter } from "./routes/me.routes.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? true }));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Attach user if headers are present on public feedback submissions
  app.use("/api/auth", createAuthRouter(requireAuth));
  app.use("/api/feedback", optionalAuth);

  const loansRouter = createLoansRouter(requireAuth, requireRole);
  const loansReadRouter = createLoansReadRouter(requireAuth, requireRole);

  app.use("/api", createBooksRouter());
  app.use("/api", loansReadRouter);
  app.use("/api", loansRouter);
  app.use("/api/admin", requireAuth, requireRole("admin"), createAdminRouter());
  app.use("/api/me", requireAuth, createMeRouter());

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof mongoose.Error.CastError) {
      res.status(400).json({ error: "Invalid identifier format." });
      return;
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  });

  return app;
}