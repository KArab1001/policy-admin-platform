import { money, niceDate, plural, type Calc } from "./pricing.ts";
import type { Entry } from "./services.ts";

/** What a statement line means to the person paying it. */
export function plain(e: Entry): string {
  const c = e.calc as Calc | null;
  if (!c) return e.type === "refund" ? `${money(e.amount)} was refunded to the card on file.` : `${money(-e.amount)} was received.`;
  if (c.kind === "charge") return `Coverage from ${niceDate(c.from)} to ${niceDate(c.to)}, ${plural(c.days, "day")}.`;
  if (c.kind === "cancel" && e.type === "change") return `The previous limit ended ${niceDate(c.cancelOn)}. Premium is charged for ${plural(c.usedDays, "day")}.`;
  if (c.kind === "cancel" && e.type === "removal") return `Removed ${niceDate(c.cancelOn)}. Premium is charged for ${plural(c.usedDays, "day")}.`;
  if (c.kind === "cancel") return `Cancelled ${niceDate(c.cancelOn)}. Premium is charged for ${plural(c.usedDays, "day")}.`;
  const d = c.newDays - c.oldDays;
  return `Effective date moved ${plural(Math.abs(d), "day")} ${d > 0 ? "earlier" : "later"}. ${d > 0 ? `Adds ${money(e.amount)}` : `Reduces premium by ${money(-e.amount)}`}.`;
}
/** Words instead of plus and minus signs. */
export const verb = (e: Entry) =>
  e.type === "payment" ? "Paid" : e.type === "refund" ? "Refunded" : e.amount < 0 ? "Credit" : e.type === "correction" ? "Added" : "Charged";
export const owed = (cents: number) => (cents > 0 ? `Owed ${money(cents)}` : cents < 0 ? `In credit ${money(-cents)}` : "Nothing owed");
