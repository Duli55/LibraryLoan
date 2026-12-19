import { Schema, model } from "mongoose";

export type Role = "student" | "staff" | "librarian" | "admin";

export interface IMember {
  memberId: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  renewalsLeft: number;
  suspended: boolean;
}

const memberSchema = new Schema<IMember>(
  {
    memberId: { type: String, required: [true, "Library ID is required"], unique: true, trim: true },
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: { type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true },
    password: { type: String, required: [true, "Password is required"], minlength: 6, select: false },
    role: { type: String, enum: ["student", "staff", "librarian", "admin"], default: "student" },
    renewalsLeft: { type: Number, default: 5, min: 0 },
    // Set by an admin. Suspended members can't sign in, borrow or be issued books.
    suspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default model<IMember>("Member", memberSchema);
