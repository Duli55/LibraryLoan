import { Schema, model } from "mongoose";

export interface ILibrarySettings {
  key: string;
  maxLoans: number;
  dailyFine: number;
  holdDays: number;
  defaultLoanDays: number;
}

const settingsSchema = new Schema<ILibrarySettings>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    maxLoans: { type: Number, required: true, default: 5, min: 1 },
    dailyFine: { type: Number, required: true, default: 1, min: 0 },
    holdDays: { type: Number, required: true, default: 3, min: 1 },
    defaultLoanDays: { type: Number, required: true, default: 14, min: 1 },
  },
  { timestamps: true }
);

export const LibrarySettings = model<ILibrarySettings>("LibrarySettings", settingsSchema);

export interface ResolvedSettings {
  maxLoans: number;
  dailyFine: number;
  holdDays: number;
  defaultLoanDays: number;
}

export async function getLibrarySettings(): Promise<ResolvedSettings> {
  const fallback: ResolvedSettings = {
    maxLoans: Number(process.env.MAX_LOANS ?? 5),
    dailyFine: Number(process.env.DAILY_FINE ?? 1),
    holdDays: Number(process.env.HOLD_DAYS ?? 3),
    defaultLoanDays: Number(process.env.DEFAULT_LOAN_DAYS ?? 14),
  };

  const doc = await LibrarySettings.findOne({ key: "default" }).lean();
  if (!doc) return fallback;

  return {
    maxLoans: doc.maxLoans ?? fallback.maxLoans,
    dailyFine: doc.dailyFine ?? fallback.dailyFine,
    holdDays: doc.holdDays ?? fallback.holdDays,
    defaultLoanDays: doc.defaultLoanDays ?? fallback.defaultLoanDays,
  };
}