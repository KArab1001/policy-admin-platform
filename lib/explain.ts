import { money, niceDate, plural, type Calc } from "./pricing.ts";
import type { Entry } from "./services.ts";

/** What a statement line means to the person paying it. */
export function plain(e: Entry): string {
  const c = e.calc as Calc | null;
  if (!c) return e.type === "refund" ? `We sent ${money(e.amount)} back to the card.` : `${money(-e.amount)} was received.`;
  if (c.kind === "charge") return `Cover from ${niceDate(c.from)}, for the ${plural(c.days, "day")} to ${niceDate(c.to)}.`;
  if (c.kind === "cancel" && e.type === "change") return `The old amount stopped on ${niceDate(c.cancelOn)}, so only ${plural(c.usedDays, "day")} of it ${c.usedDays === 1 ? "is" : "are"} charged.`;
  if (c.kind === "cancel" && e.type === "removal") return `This cover was removed from ${niceDate(c.cancelOn)}, so only ${plural(c.usedDays, "day")} ${c.usedDays === 1 ? "is" : "are"} charged.`;
  if (c.kind === "cancel") return `Cover ended ${niceDate(c.cancelOn)}, so only ${plural(c.usedDays, "day")} ${c.usedDays === 1 ? "is" : "are"} charged.`;
  const d = c.newDays - c.oldDays;
  return `Cover started ${plural(Math.abs(d), "day")} ${d > 0 ? "earlier" : "later"} than we recorded, so this ${d > 0 ? `adds ${money(e.amount)}` : `takes off ${money(-e.amount)}`}.`;
}
/** Words instead of plus and minus signs. */
export const verb = (e: Entry) =>
  e.type === "payment" ? "Paid" : e.type === "refund" ? "Refunded" : e.amount < 0 ? "Credit" : e.type === "correction" ? "Added" : "Charged";
export const owed = (cents: number) => (cents > 0 ? `Owed ${money(cents)}` : cents < 0 ? `In credit ${money(-cents)}` : "Nothing owed");
