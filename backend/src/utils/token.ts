import jwt from "jsonwebtoken";
import type { AuthUser } from "../routes/loans.routes.js";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set. Add it to backend/.env");
  }
  return secret;
}

export function signToken(user: AuthUser): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || "1d") as jwt.SignOptions["expiresIn"];
  return jwt.sign({ id: user.id, role: user.role }, getSecret(), { expiresIn });
}

export function verifyToken(token: string): AuthUser {
  const decoded = jwt.verify(token, getSecret());
  if (typeof decoded === "string" || typeof decoded.id !== "string" || typeof decoded.role !== "string") {
    throw new Error("Invalid token payload");
  }
  return { id: decoded.id, role: decoded.role as AuthUser["role"] };
}
