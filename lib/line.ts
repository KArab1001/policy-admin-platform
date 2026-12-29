// The piece of the policy year that one line on the bill is about. The tests use it to prove every line is worth its days.
import { daysBetween, type Calc } from "./pricing.ts";

/** `rest` is the part of the cover it doesn't touch. */
export type Slice = { kind: "add" | "back"; from: string; to: string; days: number; annual: number; termDays: number; rest: [string, string] | null };
export function sliceOf(c: Calc | null, policyEnd: string): Slice | null {
  if (!c || c.amount === 0) return null;
  const s = (kind: Slice["kind"], from: string, to: string, rest: Slice["rest"]): Slice => ({ kind, from, to, days: daysBetween(from, to), annual: c.annual, termDays: c.termDays, rest: rest && rest[1] > rest[0] ? rest : null });
  if (c.kind === "charge") return s("add", c.from, c.to, null);
  if (c.kind === "cancel") return s("back", c.cancelOn, policyEnd, [c.from, c.cancelOn]);
  return c.newFrom < c.oldFrom ? s("add", c.newFrom, c.oldFrom, [c.oldFrom, c.to]) : s("back", c.oldFrom, c.newFrom, [c.newFrom, c.to]);
}
