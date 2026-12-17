import { Schema, model, Types } from "mongoose";

export interface ILoan {
  book: Types.ObjectId;
  member: Types.ObjectId;
  barcode: string;
  borrowedOn: Date;
  dueDate: Date;
  returnedOn?: Date;
  renewals: number;
  fine: number;
  finePaid: boolean;
}

const loanSchema = new Schema<ILoan>(
  {
    book: { type: Schema.Types.ObjectId, ref: "Book", required: [true, "Book is required"] },
    member: { type: Schema.Types.ObjectId, ref: "Member", required: [true, "Member is required"] },
    barcode: { type: String, required: [true, "Barcode is required"], trim: true },
    borrowedOn: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date, required: [true, "Due date is required"] },
    returnedOn: { type: Date },
    renewals: { type: Number, default: 0, min: 0 },
    fine: { type: Number, default: 0, min: 0 },
    finePaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

loanSchema.index({ member: 1, returnedOn: 1 });

export default model<ILoan>("Loan", loanSchema);
