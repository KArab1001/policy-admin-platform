// All money is integer cents. All dates are YYYY-MM-DD strings. No clocks, no database:
// the browser preview, the server and the tests all run this same file.

export const PRODUCTS = {
  studio: { label: "Commercial property", rateBps: 120, blurb: "Fit-out, furniture and stock" },
  device: { label: "Treatment equipment", rateBps: 365, blurb: "Lasers, LED and treatment machines" },
  stock: { label: "Extra stock", rateBps: 80, blurb: "Retail and backbar products" },
  income: { label: "Lost income", rateBps: 40, blurb: "Income while the studio is closed for repairs" },
  liability: { label: "General liability", rateBps: 5, blurb: "If a client is hurt and makes a claim" },
  umbrella: { label: "Umbrella", rateBps: 3, blurb: "Extra on top of general liability" },
} as const;
export type ProductKey = keyof typeof PRODUCTS;

export type Calc =
  | { kind: "charge"; insuredValue: number; rateBps: number; annual: number; termDays: number; from: string; to: string; days: number; amount: number }
  | { kind: "correction"; annual: number; termDays: number; to: string; oldFrom: string; newFrom: string; oldDays: number; newDays: number; oldAmount: number; newAmount: number; amount: number }
  | { kind: "cancel"; annual: number; termDays: number; from: string; cancelOn: string; usedDays: number; charged: number; earned: number; amount: number };

const DAY = 86_400_000;
export function isDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export const addDays = (d: string, n: number) =>
  new Date(Date.parse(d + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY);

/** One year on. The end date itself is not covered, so a normal term is 365 days. */
export function termEnd(start: string) {
  const [y, m, d] = start.split("-").map(Number);
  return new Date(Date.UTC(y + 1, m - 1, d)).toISOString().slice(0, 10);
}

/** Round half up, once, at the very end. */
const divRound = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d));
export const annualPremium = (insuredValue: number, rateBps: number) => divRound(insuredValue * rateBps, 10_000);
export const proRata = (annual: number, days: number, termDays: number) => divRound(annual * days, termDays);

export function priceCharge(i: { insuredValue: number; rateBps: number; from: string; termStart: string; termEnd: string }): Calc & { kind: "charge" } {
  const annual = annualPremium(i.insuredValue, i.rateBps);
  const termDays = daysBetween(i.termStart, i.termEnd);
  const days = daysBetween(i.from, i.termEnd);
  return { kind: "charge", insuredValue: i.insuredValue, rateBps: i.rateBps, annual, termDays, from: i.from, to: i.termEnd, days, amount: proRata(annual, days, termDays) };
}

/** The correction is only ever the difference between what was billed and what should have been. */
export function priceCorrection(i: { annual: number; billed: number; oldFrom: string; newFrom: string; termStart: string; termEnd: string }): Calc & { kind: "correction" } {
  const termDays = daysBetween(i.termStart, i.termEnd);
  const oldDays = daysBetween(i.oldFrom, i.termEnd);
  const newDays = daysBetween(i.newFrom, i.termEnd);
  const newAmount = proRata(i.annual, newDays, termDays);
  return { kind: "correction", annual: i.annual, termDays, to: i.termEnd, oldFrom: i.oldFrom, newFrom: i.newFrom, oldDays, newDays, oldAmount: i.billed, newAmount, amount: newAmount - i.billed };
}

/** Pro-rata, no fee. Cover stops at the start of the cancellation date, so that day is not charged. */
export function priceCancel(i: { annual: number; billed: number; from: string; cancelOn: string; termStart: string; termEnd: string }): Calc & { kind: "cancel" } {
  const termDays = daysBetween(i.termStart, i.termEnd);
  const usedDays = Math.max(0, daysBetween(i.from, i.cancelOn));
  const earned = proRata(i.annual, usedDays, termDays);
  return { kind: "cancel", annual: i.annual, termDays, from: i.from, cancelOn: i.cancelOn, usedDays, charged: i.billed, earned, amount: earned - i.billed };
}

export const money = (c: number) =>
  (c < 0 ? "−" : "") + "$" + (Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const niceDate = (d: string) =>
  new Date(d.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** Whole dollars when there are no cents. */
export const usd = (c: number) =>
  (c < 0 ? "−" : "") + "$" + (Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
