import { getSettings } from "../services/admin.service.js";

export interface ResolvedSettings {
  maxLoans: number;
  dailyFine: number;
  holdDays: number;
  defaultLoanDays: number;
}

/** The library rules the admin sets on the Settings page (saved in models/Settings.ts). */
export async function getLibrarySettings(): Promise<ResolvedSettings> {
  const s = await getSettings();
  return { maxLoans: s.maxLoans, dailyFine: s.dailyFine, holdDays: s.holdDays, defaultLoanDays: s.loanPeriodDays };
}
