import type { RequestHandler } from "express";
import type { AuthUser, MemberRole } from "../routes/loans.routes.js";

const VALID_ROLES: MemberRole[] = ["student", "staff", "librarian"];

// TEMPORARY: replace with Renny's JWT middleware once merged
export const requireAuth: RequestHandler = (req, res, next) => {
  const id = req.header("x-dev-user-id");
  const roleHeader = req.header("x-dev-role") as MemberRole | undefined;

  if (!id) {
    res.status(401).json({ error: "Missing x-dev-user-id header." });
    return;
  }

  const role: MemberRole = roleHeader && VALID_ROLES.includes(roleHeader) ? roleHeader : "student";
  (req as typeof req & { user?: AuthUser }).user = { id, role };
  next();
};

export const optionalAuth: RequestHandler = (req, _res, next) => {
  const id = req.header("x-dev-user-id");
  const roleHeader = req.header("x-dev-role") as MemberRole | undefined;
  if (id) {
    const role: MemberRole = roleHeader && VALID_ROLES.includes(roleHeader) ? roleHeader : "student";
    (req as typeof req & { user?: AuthUser }).user = { id, role };
  }
  next();
};

export function requireRole(...roles: MemberRole[]): RequestHandler {
  return (req, res, next) => {
    const user = (req as typeof req & { user?: AuthUser }).user;
    if (!user) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "Forbidden." });
      return;
    }
    next();
  };
}