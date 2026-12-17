import { Schema, model } from "mongoose";

export type Role = "student" | "staff" | "librarian";

export interface IMember {
  memberId: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  renewalsLeft: number;
}

const memberSchema = new Schema<IMember>(
  {
    memberId: { type: String, required: [true, "Library ID is required"], unique: true, trim: true },
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: { type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true },
    password: { type: String, required: [true, "Password is required"], minlength: 6, select: false },
    role: { type: String, enum: ["student", "staff", "librarian"], default: "student" },
    renewalsLeft: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true }
);

export default model<IMember>("Member", memberSchema);
