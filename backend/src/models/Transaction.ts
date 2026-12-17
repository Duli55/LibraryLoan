import { Schema, model, Types } from "mongoose";

export interface ITransaction {
  member: Types.ObjectId;
  book: Types.ObjectId;
  barcode?: string;
  action: "Borrowed" | "Returned";
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    barcode: { type: String, trim: true },
    action: { type: String, enum: ["Borrowed", "Returned"], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default model<ITransaction>("Transaction", transactionSchema);
