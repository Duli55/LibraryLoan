/**
 * Small pure helpers for the admin API (no database), so they're easy to test.
 */
import { HttpError } from "../errors/HttpError.js";
import { DEFAULT_SETTINGS, type ISettings } from "../models/Settings.js";

const LIMITS: Record<keyof ISettings, { min: number; max: number; integer: boolean; label: string }> = {
  maxLoans: { min: 1, max: 20, integer: true, label: "Max loans" },
  loanPeriodDays: { min: 1, max: 90, integer: true, label: "Loan period" },
  dailyFine: { min: 0, max: 100, integer: false, label: "Daily fine" },
  renewalsPerSemester: { min: 0, max: 20, integer: true, label: "Renewals per semester" },
  holdDays: { min: 1, max: 14, integer: true, label: "Hold days" },
};

/** Check a settings update. Only known fields are kept; missing fields keep their current value. */
export function validateSettings(input: unknown, current: ISettings = DEFAULT_SETTINGS): ISettings {
  if (!input || typeof input !== "object") throw new HttpError(400, "Send the settings as a JSON object.");
  const next: ISettings = { ...current };
  for (const key of Object.keys(LIMITS) as (keyof ISettings)[]) {
    const raw = (input as Record<string, unknown>)[key];
    if (raw === undefined) continue;
    const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
    const rule = LIMITS[key];
    if (typeof value !== "number" || !Number.isFinite(value)) throw new HttpError(400, `${rule.label} must be a number.`);
    if (rule.integer && !Number.isInteger(value)) throw new HttpError(400, `${rule.label} must be a whole number.`);
    if (value < rule.min || value > rule.max) {
      throw new HttpError(400, `${rule.label} must be between ${rule.min} and ${rule.max}.`);
    }
    next[key] = value;
  }
  return next;
}

/** "Things Fall Apart!" → "things-fall-apart" */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Category → barcode prefix: "Computer Science" → "CS", "Fiction" → "FI". */
export function barcodePrefix(category: string): string {
  const words = category.toUpperCase().replace(/[^A-Z ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length >= 2) return words[0][0] + words[1][0];
  if (words.length === 1) return words[0].slice(0, 2).padEnd(2, "X");
  return "GN";
}

/** Next free 4-digit book number, from barcodes like "CS-0513-01". */
export function nextBookNumber(existingBarcodes: string[]): number {
  let max = 0;
  for (const code of existingBarcodes) {
    const match = /-(\d{4})-\d{2}$/.exec(code);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return max + 1;
}

/** Barcode base of a book from one of its copies: "CS-0513-01" → "CS-0513". */
export function baseOf(barcode: string): string | null {
  const match = /^(.+-\d{4})-\d{2}$/.exec(barcode);
  return match ? match[1] : null;
}

/** New copies continue the numbering: existing Copy 1–2 + 2 more → Copy 3 (…-03), Copy 4 (…-04). */
export function makeCopies(base: string, alreadyHave: number, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 20) throw new HttpError(400, "Add between 1 and 20 copies.");
  if (alreadyHave + count > 99) throw new HttpError(400, "A book can have at most 99 copies.");
  return Array.from({ length: count }, (_, i) => {
    const n = alreadyHave + i + 1;
    return { barcode: `${base}-${String(n).padStart(2, "0")}`, label: `Copy ${n}`, status: "in" as const };
  });
}

export function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
