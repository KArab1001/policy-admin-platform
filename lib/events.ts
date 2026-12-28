// "Am I covered?" answered from the policy itself, not from a chatbot. The same file runs on the homepage and in the portal.
import { PRODUCTS, usd, type ProductKey } from "./pricing.ts";

export const FIRST = 100_000; // what the customer pays first on property, vehicle and cyber claims
type Happening = { key: string; label: string; product: ProductKey | null; pays: string };
export const EVENTS: Happening[] = [
  { key: "slip", label: "A customer slips and gets hurt", product: "liability", pays: "their claim against you" },
  { key: "fire", label: "There's a fire", product: "property", pays: "your equipment, stock and fit-out" },
  { key: "theft", label: "Someone breaks in and steals stock", product: "property", pays: "what was taken" },
  { key: "crash", label: "Your van is in a crash", product: "auto", pays: "the damage to it" },
  { key: "hurt", label: "Someone on your team is hurt at work", product: "workers", pays: "their medical bills and lost wages" },
  { key: "hack", label: "Customer data is leaked", product: "cyber", pays: "getting back up and telling the people affected" },
  { key: "flood", label: "A flood comes in", product: null, pays: "" },
];
export type Held = { product: string; name: string; value: number };
export type Answer = { yes: boolean; title: string; text: string; add: ProductKey | null };

export function check(key: string, held: Held[]): Answer {
  const e = EVENTS.find((x) => x.key === key)!;
  if (!e.product) return { yes: false, title: "No, you're not covered", text: "None of the five kinds of insurance here pay for floods. You'd need separate flood insurance.", add: null };
  const mine = held.filter((h) => h.product === e.product), label = PRODUCTS[e.product].label.toLowerCase();
  if (!mine.length) return { yes: false, title: "No, not yet", text: `This needs ${label}, which isn't on the policy.`, add: e.product };
  const most = mine.map((h) => (mine.length > 1 ? `${usd(h.value)} for ${h.name}` : usd(h.value))).join(", ");
  if (e.product === "workers") return { yes: true, title: "Yes, you're covered", text: `Workers' compensation pays for ${e.pays}.`, add: null };
  const first = e.product === "liability" ? "" : ` You pay the first ${usd(FIRST)}.`;
  return { yes: true, title: "Yes, you're covered", text: `It pays for ${e.pays}, up to ${most}.${first}`, add: null };
}
