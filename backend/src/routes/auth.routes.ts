import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import { Member } from "../models/index.js";
import { HttpError } from "../errors/HttpError.js";
import { signToken } from "../utils/token.js";
import type { AuthUser } from "./loans.routes.js";

const MIN_PASSWORD_LENGTH = 6;

function publicMember(m: { _id: unknown; memberId: string; name: string; email: string; role: string; renewalsLeft: number }) {
  return { id: String(m._id), memberId: m.memberId, name: m.name, email: m.email, role: m.role, renewalsLeft: m.renewalsLeft };
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function createAuthRouter(requireAuth: RequestHandler) {
  const router = Router();
  router.post("/register", async (req, res, next) => {
    try {
      const { memberId, name, email, password } = req.body ?? {};
      if (!isText(memberId) || !isText(name) || !isText(email) || typeof password !== "string") {
        throw new HttpError(400, "Library ID, name, email and password are required.");
      }
      // Check the plain password here: the model's minlength only sees the hash.
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      }
      const exists = await Member.exists({
        $or: [{ memberId: memberId.trim() }, { email: email.trim().toLowerCase() }],
      });
      if (exists) throw new HttpError(409, "An account with that library ID or email already exists.");

      const member = await Member.create({
        memberId,
        name,
        email,
        password: await bcrypt.hash(password, 10),
        role: "student",
      });
      const token = signToken({ id: String(member._id), role: member.role });
      res.status(201).json({ data: { token, member: publicMember(member) } });
    } catch (err) {
      next(err);
    }
  });


  router.post("/login", async (req, res, next) => {
    try {
      const { idOrEmail, password, staff } = req.body ?? {};
      if (!isText(idOrEmail) || !isText(password)) {
        throw new HttpError(400, "Enter your ID and password.");
      }
      const value = idOrEmail.trim();
      
      const member = await Member.findOne({
        $or: [{ memberId: value }, { email: value.toLowerCase() }],
      }).select("+password");

      const passwordOk = member ? await bcrypt.compare(password, member.password) : false;
      if (!member || !passwordOk) throw new HttpError(401, "Incorrect ID or password.");

      if (member.suspended) {
        throw new HttpError(403, "This account is suspended. Contact the library admin.");
      }

      if (staff === true && member.role !== "librarian") {
        throw new HttpError(403, "That account is not a staff account.");
      }
      if (staff === false && member.role === "librarian") {
        throw new HttpError(403, "Use “Staff sign in” for librarian accounts.");
      }

      const token = signToken({ id: String(member._id), role: member.role });
      res.json({ data: { token, member: publicMember(member) } });
    } catch (err) {
      next(err);
    }
  });

  router.get("/me", requireAuth, async (req, res, next) => {
    try {
      const user = (req as typeof req & { user?: AuthUser }).user;
      const member = user ? await Member.findById(user.id) : null;
      if (!member) throw new HttpError(401, "Account not found. Please sign in again.");
      if (member.suspended) throw new HttpError(403, "This account is suspended. Contact the library admin.");
      res.json({ data: publicMember(member) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
