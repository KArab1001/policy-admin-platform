// What a customer tells us, and what it costs. Runs in the browser and on the server, so the price beside the form is the price they pay.
import { BASE, PRODUCTS, annualPremium, type ProductKey, type Rates } from "./pricing.ts";

export const COVERS = ["property", "liability", "auto", "workers", "cyber"] as const;
export type CoverKey = (typeof COVERS)[number];
/** Each trade, its plural, and the cover it usually needs, so nobody starts from an empty list. */
const TRADE_INFO: Record<string, [string, CoverKey[]]> = {
  "Contractor": ["Contractors", ["liability", "auto", "workers"]],
  "Restaurant": ["Restaurants", ["property", "liability", "workers"]],
  "Retail shop": ["Retail shops", ["property", "liability"]],
  "Professional office": ["Professional offices", ["liability", "cyber"]],
  "Delivery company": ["Delivery companies", ["liability", "auto", "workers"]],
};
export const TRADES = Object.keys(TRADE_INFO);
export const suggested = (trade: string): CoverKey[] => TRADE_INFO[trade]?.[1] ?? ["property", "liability"];
export const STATES = { CA: "California", NY: "New York", TX: "Texas", FL: "Florida" } as const;
export const STEPS = ["Started", "Business", "Coverage", "Limits"] as const;
export type Answers = {
  street?: string; city?: string; state?: string; zip?: string; tenure?: "rent" | "own" | "none";
  covers?: CoverKey[]; property?: number; liability?: number; vehicleName?: string; vehicle?: number; payroll?: number; cyber?: number;
  start?: string; sprinklers?: "yes" | "no"; claims?: "yes" | "no";
};
export type Line = { product: ProductKey; name: string; insuredValue: number; rateBps: number; annual: number };

export const LIMITS = { liability: [100_000_000, 200_000_000], cyber: [25_000_000, 50_000_000, 100_000_000] } as const;
export const DEFAULTS = { property: 12_000_000, vehicle: 4_000_000, payroll: 20_000_000, liability: 100_000_000, cyber: 25_000_000 };
/** No sprinklers means a bigger fire, so the building's contents cost more to insure. */
export const propertyRate = (a: Answers, r: Rates) => r.property + (a.sprinklers === "no" ? r.noSprinklers : 0);
/** Always in the same order, and only covers we sell. */
export const allowed = (covers: readonly string[]): CoverKey[] => COVERS.filter((c) => covers.includes(c));

export function linesFor(a: Answers, r: Rates): Line[] {
  const amount: Record<CoverKey, number> = { property: a.property ?? 0, liability: a.liability ?? DEFAULTS.liability, auto: a.vehicle ?? 0, workers: a.payroll ?? 0, cyber: a.cyber ?? DEFAULTS.cyber };
  return allowed(a.covers ?? []).map((product) => {
    const rateBps = product === "property" ? propertyRate(a, r) : r[product];
    const name = (product === "auto" && a.vehicleName?.trim()) || PRODUCTS[product].label;
    return { product, name, insuredValue: amount[product], rateBps, annual: annualPremium(amount[product], rateBps) };
  });
}
/** Limits are a real choice, so they're priced side by side. Values and payroll are facts, so they stay as they are. */
export function levels(a: Answers, r: Rates) {
  const has = (k: CoverKey) => a.covers?.includes(k), most = has("cyber") ? 3 : has("liability") ? 2 : 0;
  return ["Standard", "More", "Most"].slice(0, most).map((name, i) => {
    const pick = { liability: LIMITS.liability[Math.min(i, 1)], cyber: LIMITS.cyber[i] };
    return { name, pick, total: totalFor({ ...a, ...pick }, r), on: (!has("liability") || a.liability === pick.liability) && (!has("cyber") || a.cyber === pick.cyber) };
  });
}
export const totalFor = (a: Answers, r: Rates) => linesFor(a, r).reduce((n, l) => n + l.annual, 0);

/** A saved quote keeps the prices it was given, whatever happens to the price list after. */
type Saved = { answers: Answers; rates?: Rates | null };
export const quoteLines = (q: Saved) => linesFor(q.answers, q.rates ?? BASE);
export const quoteTotal = (q: Saved) => totalFor(q.answers, q.rates ?? BASE);

const WORDS: Record<string, RegExp> = {
  "Restaurant": /restaurant|cafe|café|coffee|bak(er|ing)|bar\b|pizza|food|cater|chef|kitchen|deli\b/,
  "Delivery company": /deliver|courier|truck|freight|haul|logistic|moving|mover|driver|taxi/,
  "Contractor": /contract|build|plumb|electric|roof|paint|carpent|landscap|garden|handy|hvac|floor|tile|construct|clean/,
  "Professional office": /office|account|bookkeep|consult|lawyer|law\b|legal|market|software|design|agency|tech\b|architect|estate|studio/,
  "Retail shop": /shop|store|retail|florist|flower|boutique|cloth|book|jewel|grocer|sell/,
};
/** Turns "I'm a plumber" into a trade. Null means ask again, because a wrong guess gives a wrong price. */
export const tradeFrom = (text: string) => TRADES.find((t) => t.toLowerCase() === text.trim().toLowerCase()) ?? Object.keys(WORDS).find((t) => WORDS[t].test(text.toLowerCase())) ?? null;
/** What each coverage is for, in one line. */
export const PAYS: Record<CoverKey, string> = {
  property: "Contents, stock and equipment at the insured premises.",
  liability: "Third-party bodily injury and property damage.",
  auto: "Physical damage and theft for vehicles used for business.",
  workers: "Medical expenses and lost wages for injured employees.",
  cyber: "Data breach response and recovery.",
};
