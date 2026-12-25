import { Router, type RequestHandler } from "express";
import * as admin from "../services/admin.service.js";

/**
 * Admin API, mounted in app.ts as:
 *   app.use("/api/admin", requireAuth, requireRole("admin"), createAdminRouter())
 * so every route below needs an admin token.
 *
 *   GET   /admin/overview                    counts for the admin dashboard
 *   GET   /admin/members?role=&q=&suspended= list accounts (with active loan counts)
 *   PATCH /admin/members/:memberId/suspension { suspended: true|false }   (library ID, e.g. 10987654)
 *   POST  /admin/staff                       { name, email, password, memberId? } → new librarian (ID generated)
 *   GET   /admin/books                       catalog with copy counts
 *   POST  /admin/books                       { title, authors, category, format?, shelf?, branch?, loanPeriodDays?, copies? }
 *   POST  /admin/books/:slug/copies          { count }
 *   GET   /admin/fines/summary               unpaid fines, fines building up on overdue loans, totals
 *   GET   /admin/fines?status=unpaid|paid|all
 *   POST  /admin/fines/:loanId/paid
 *   GET   /admin/reports?days=30             leave days out for all time
 *   GET   /admin/settings
 *   PUT   /admin/settings                    { maxLoans?, loanPeriodDays?, dailyFine?, renewalsPerSemester?, holdDays? }
 */
export function createAdminRouter() {
  const router = Router();

  /** Runs the handler and sends { data }, or passes errors to the error handler in app.ts. */
  const send =
    (status: number, handler: (req: Parameters<RequestHandler>[0]) => Promise<unknown>): RequestHandler =>
    async (req, res, next) => {
      try {
        res.status(status).json({ data: await handler(req) });
      } catch (err) {
        next(err);
      }
    };

  const text = (value: unknown) => (typeof value === "string" ? value : undefined);

  router.get("/overview", send(200, () => admin.getOverview()));

  router.get(
    "/members",
    send(200, (req) =>
      admin.listMembers({ role: text(req.query.role), q: text(req.query.q), suspended: text(req.query.suspended) })
    )
  );
  router.patch(
    "/members/:memberId/suspension",
    send(200, (req) => admin.setSuspended(String(req.params.memberId), req.body?.suspended))
  );
  router.post("/staff", send(201, (req) => admin.addLibrarian(req.body ?? {})));

  router.get("/books", send(200, () => admin.listBooks()));
  router.post("/books", send(201, (req) => admin.addBook(req.body ?? {})));
  router.post("/books/:slug/copies", send(201, (req) => admin.addCopies(String(req.params.slug), req.body?.count)));

  router.get("/fines/summary", send(200, () => admin.getFinesSummary()));
  router.get("/fines", send(200, (req) => admin.listFines(text(req.query.status) ?? "unpaid")));
  router.post("/fines/:loanId/paid", send(200, (req) => admin.markFinePaid(String(req.params.loanId))));

  router.get("/reports", send(200, (req) => admin.getReports(req.query.days)));

  router.get("/settings", send(200, () => admin.getSettings()));
  router.put("/settings", send(200, (req) => admin.updateSettings(req.body)));

  return router;
}
