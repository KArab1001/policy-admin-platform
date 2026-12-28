// What a customer tells us, and what it costs. Runs in the browser and on the server, so the price beside the form is the price she pays.
import { PRODUCTS, annualPremium, type ProductKey } from "./pricing.ts";

export const TRADES = ["Skin and laser studio", "Hair salon", "Nail studio", "Lash and brow studio", "Barber shop"] as const;
export const STATES = { CA: "California", NY: "New York", TX: "Texas" } as const;
export const STEPS = ["Started", "Business", "Cover", "Values"] as const;
export const COVERS = ["studio", "device", "income", "liability", "umbrella"] as const;
export type CoverKey = (typeof COVERS)[number];
export type Answers = {
  street?: string; city?: string; state?: string; zip?: string; tenure?: "rent" | "own";
  covers?: CoverKey[]; property?: number; equipmentName?: string; equipment?: number; income?: number;
  start?: string; sprinklers?: "yes" | "no"; claims?: "yes" | "no";
};
export type Line = { product: ProductKey; name: string; insuredValue: number; rateBps: number; annual: number };

export const DEFAULTS = { property: 12_000_000, equipment: 4_000_000, income: 6_000_000 };
/** What fits each trade, so nobody starts from an empty list. */
export const suggested = (trade: string): CoverKey[] => (trade === "Skin and laser studio" ? ["studio", "device"] : ["studio", "liability"]);
/** No sprinklers means a bigger fire, so the building's contents cost more to insure. */
export const propertyRate = (a: Answers) => PRODUCTS.studio.rateBps + (a.sprinklers === "no" ? 10 : 0);
export const allowed = (covers: CoverKey[]) => (covers.includes("liability") ? covers : covers.filter((c) => c !== "umbrella"));

export function linesFor(a: Answers): Line[] {
  const line = (product: ProductKey, name: string, insuredValue: number, rateBps: number = PRODUCTS[product].rateBps): Line => ({ product, name, insuredValue, rateBps, annual: annualPremium(insuredValue, rateBps) });
  return allowed(a.covers ?? []).map((c) =>
    c === "studio" ? line("studio", "Commercial property", a.property ?? 0, propertyRate(a))
    : c === "device" ? line("device", a.equipmentName?.trim() || "Treatment equipment", a.equipment ?? 0)
    : c === "income" ? line("income", "Lost income", a.income ?? 0)
    : c === "liability" ? line("liability", "General liability", 100_000_000)
    : line("umbrella", "Umbrella", 100_000_000));
}
export const totalFor = (a: Answers) => linesFor(a).reduce((n, l) => n + l.annual, 0);
