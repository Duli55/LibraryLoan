import { Schema, model } from "mongoose";

export type CopyStatus = "in" | "out" | "held";

export interface ICopy {
  barcode: string;
  label: string;
  status: CopyStatus;
}

export interface IBook {
  slug: string;
  title: string;
  authors: string;
  category: string;
  format: "Print book" | "E-book";
  shelf: string;
  branch: string;
  loanPeriodDays: number;
  coverColor: string;
  copies: ICopy[];
}

const copySchema = new Schema<ICopy>(
  {
    barcode: { type: String, required: [true, "Barcode is required"], trim: true },
    label: { type: String, required: true, trim: true },
    status: { type: String, enum: ["in", "out", "held"], default: "in" },
  },
  { _id: false }
);

const bookSchema = new Schema<IBook>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: [true, "Title is required"], trim: true },
    authors: { type: String, required: [true, "Authors are required"], trim: true },
    category: { type: String, required: [true, "Category is required"], trim: true },
    format: { type: String, enum: ["Print book", "E-book"], default: "Print book" },
    shelf: { type: String, trim: true },
    branch: { type: String, default: "Main Library", trim: true },
    loanPeriodDays: { type: Number, default: 14, min: 1 },
    coverColor: { type: String, default: "#1d4ed8" },
    copies: { type: [copySchema], default: [] },
  },
  { timestamps: true }
);

bookSchema.index(
  { "copies.barcode": 1 },
  { unique: true, partialFilterExpression: { "copies.barcode": { $exists: true } } }
);
bookSchema.index({ title: "text", authors: "text" });

export default model<IBook>("Book", bookSchema);
