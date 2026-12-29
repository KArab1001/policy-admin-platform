// All money is integer cents. All dates are YYYY-MM-DD strings. No clocks, no database:
// the browser preview, the server and the tests all run this same file.

/** The five kinds of commercial insurance. Each price is an amount times a yearly rate; `basis` says what the amount is. The rates live in price lists (lib/prices.ts). */
export const PRODUCTS = {
  property: { label: "Commercial property", basis: "Insured value" },
  liability: { label: "General liability", basis: "Limit" },
  auto: { label: "Commercial auto", basis: "Vehicle value" },
  workers: { label: "Workers' compensation", basis: "Annual payroll" },
  cyber: { label: "Cyber", basis: "Limit" },
} as const;
export type ProductKey = keyof typeof PRODUCTS;
/** Yearly rates in hundredths of a percent: 120 is 1.20%. `noSprinklers` is added to property. */
export type Rates = Record<ProductKey, number> & { noSprinklers: number };
/** Price list 1. The sample policies were sold with it, and so were quotes from before price lists existed. */
export const BASE: Rates = { property: 120, liability: 5, auto: 365, workers: 150, cyber: 30, noSprinklers: 10 };
export const pct = (bps: number) => `${(bps / 100).toFixed(2)}%`;
export const isProduct = (k: string): k is ProductKey => Object.hasOwn(PRODUCTS, k);
export const basisOf = (k: string) => (isProduct(k) ? PRODUCTS[k].basis : "Insured value");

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

/** `to` is only given for cover that stopped before the policy does.
 *  The correction is only ever the difference between what was billed and what should have been. */
export function priceCorrection(i: { annual: number; billed: number; oldFrom: string; newFrom: string; termStart: string; termEnd: string; to?: string }): Calc & { kind: "correction" } {
  const to = i.to ?? i.termEnd;
  const termDays = daysBetween(i.termStart, i.termEnd);
  const oldDays = daysBetween(i.oldFrom, to);
  const newDays = daysBetween(i.newFrom, to);
  const newAmount = proRata(i.annual, newDays, termDays);
  return { kind: "correction", annual: i.annual, termDays, to, oldFrom: i.oldFrom, newFrom: i.newFrom, oldDays, newDays, oldAmount: i.billed, newAmount, amount: newAmount - i.billed };
}

/** Pro-rata, no fee. Cover stops at the start of the cancellation date, so that day is not charged. */
export function priceCancel(i: { annual: number; billed: number; from: string; cancelOn: string; termStart: string; termEnd: string; to?: string }): Calc & { kind: "cancel" } {
  const termDays = daysBetween(i.termStart, i.termEnd);
  const usedDays = Math.max(0, daysBetween(i.from, i.to && i.to < i.cancelOn ? i.to : i.cancelOn));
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
/** What one day costs, saying "about" when it isn't a whole number of cents. */
export const daily = (annual: number, days = 365) => `${annual % days ? "about " : ""}${money(Math.round(annual / days))}`;
