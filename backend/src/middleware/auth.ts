import type { Request, RequestHandler } from "express";
import type { AuthUser, MemberRole } from "../routes/loans.routes.js";
import { verifyToken } from "../utils/token.js";

type RequestWithUser = Request & { user?: AuthUser };


function userFromHeader(req: Request): AuthUser | undefined {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) return undefined;
  return verifyToken(header.slice("Bearer ".length));
}

export const requireAuth: RequestHandler = (req, res, next) => {
  let user: AuthUser | undefined;
  try {
    user = userFromHeader(req);
  } catch {
    res.status(401).json({ error: "Your session has expired. Please sign in again." });
    return;
  }
  if (!user) {
    res.status(401).json({ error: "Please sign in first." });
    return;
  }
  (req as RequestWithUser).user = user;
  next();
};

// Guests get through too, but a signed-in user is attached (used for feedback).
export const optionalAuth: RequestHandler = (req, _res, next) => {
  try {
    const user = userFromHeader(req);
    if (user) (req as RequestWithUser).user = user;
  } catch {
    
  }
  next();
};

export function requireRole(...roles: MemberRole[]): RequestHandler {
  return (req, res, next) => {
    const user = (req as RequestWithUser).user;
    if (!user) {
      res.status(401).json({ error: "Please sign in first." });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "You do not have permission to do that." });
      return;
    }
    next();
  };
}
