import { Schema, model } from "mongoose";

/** Library rules the admin can change. There is only ever one Settings document. */
export interface ISettings {
  maxLoans: number;
  loanPeriodDays: number;
  dailyFine: number; // GH₵ per late day
  renewalsPerSemester: number;
  holdDays: number; // days a ready reservation is kept
}

/** Same values the loans service uses today (MAX_LOANS, DAILY_FINE, HOLD_DAYS). */
export const DEFAULT_SETTINGS: ISettings = {
  maxLoans: 5,
  loanPeriodDays: 14,
  dailyFine: 1,
  renewalsPerSemester: 5,
  holdDays: 3,
};

const settingsSchema = new Schema<ISettings>(
  {
    maxLoans: { type: Number, required: true, min: 1, max: 20 },
    loanPeriodDays: { type: Number, required: true, min: 1, max: 90 },
    dailyFine: { type: Number, required: true, min: 0, max: 100 },
    renewalsPerSemester: { type: Number, required: true, min: 0, max: 20 },
    holdDays: { type: Number, required: true, min: 1, max: 14 },
  },
  { timestamps: true }
);

export default model<ISettings>("Settings", settingsSchema);
