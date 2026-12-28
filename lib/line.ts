// The policy as a picture. Width is days and height is what a day costs, so the area is the money.
// Runs in the browser, on the server and in the tests.
import { daysBetween, type Calc, type ProductKey } from "./pricing.ts";

/** One cover on the line, in days from the start of the policy. It ran until `to`; it was going to run until `until`. */
export type Band = { key: string; /** Which cover it is, for its shade. */ tone?: ProductKey; label: string; annual: number; from: number; to: number; until: number };
export type Part = { key: string; tone?: ProductKey; label: string; annual: number; kind: "on" | "back" };
export type Cell = { from: number; to: number; parts: Part[] };

/** Cuts the year wherever something changes. Between two cuts, nothing does. */
export function cellsOf(bands: Band[], span: number, cuts: number[] = []): Cell[] {
  const at = [...new Set([0, span, ...cuts, ...bands.flatMap((b) => [b.from, b.to, b.until])])].filter((d) => d >= 0 && d <= span).sort((a, b) => a - b);
  return at.slice(1).map((to, i) => {
    const from = at[i], here = bands.filter((b) => b.from <= from && to <= b.until);
    const parts = here.map((b): Part => ({ key: b.key, ...(b.tone && { tone: b.tone }), label: b.label, annual: b.annual, kind: to <= b.to ? "on" : "back" }));
    return { from, to, parts: [...parts.filter((p) => p.kind === "on"), ...parts.filter((p) => p.kind === "back")] };
  });
}

type Cover = { id: string; name: string; product?: string; annual: number; effective_date: string; ended_on: string | null; replaces: string | null };
type Term = { start_date: string; end_date: string; cancelled_on: string | null };
const least = (a: string, b: string) => (a < b ? a : b);
/** A real policy's covers. Days given back stay on the picture, unless another cover took their place. */
export function bandsOf(p: Term, covers: Cover[]): Band[] {
  const day = (d: string) => daysBetween(p.start_date, d), last = p.cancelled_on ? least(p.cancelled_on, p.end_date) : p.end_date;
  return covers.map((c) => {
    const to = least(c.ended_on ?? p.end_date, last), replaced = covers.some((x) => x.replaces === c.id);
    return { key: c.id, tone: c.product as ProductKey | undefined, label: c.name, annual: c.annual, from: day(c.effective_date), to: day(to), until: day(replaced ? to : p.end_date) };
  }).filter((b) => b.until > b.from);
}

/** The piece of the year that one line on the bill is about. `rest` is the part of the cover it doesn't touch. */
export type Slice = { kind: "add" | "back"; from: string; to: string; days: number; annual: number; termDays: number; rest: [string, string] | null };
export function sliceOf(c: Calc | null, policyEnd: string): Slice | null {
  if (!c || c.amount === 0) return null;
  const s = (kind: Slice["kind"], from: string, to: string, rest: Slice["rest"]): Slice => ({ kind, from, to, days: daysBetween(from, to), annual: c.annual, termDays: c.termDays, rest: rest && rest[1] > rest[0] ? rest : null });
  if (c.kind === "charge") return s("add", c.from, c.to, null);
  if (c.kind === "cancel") return s("back", c.cancelOn, policyEnd, [c.from, c.cancelOn]);
  return c.newFrom < c.oldFrom ? s("add", c.newFrom, c.oldFrom, [c.oldFrom, c.to]) : s("back", c.oldFrom, c.newFrom, [c.newFrom, c.to]);
}
