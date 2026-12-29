import { query, type Row } from "./db.ts";
import { PRODUCTS, addDays, daysBetween, type ProductKey } from "./pricing.ts";
import { changesToCheck, customers, quotesToReview } from "./sales.ts";
import { today } from "./services.ts";

export const PERIODS = { "4w": "Last 4 weeks", "12w": "Last 12 weeks", "12m": "Last 12 months" } as const;
export type Period = keyof typeof PERIODS;
export const isPeriod = (k: unknown): k is Period => typeof k === "string" && Object.hasOwn(PERIODS, k);

/** One cover with its policy's dates. It runs from `from` up to, but not including, `to`. */
export type Cover = { policy: string; customer: string; product: ProductKey; annual: number; from: string; to: string; termDays: number };
export type Cash = { on: string; amount: number };
export type Loss = { on: string; estimate: number; status: string };
export type Lead = { started: string; bought: boolean; source: string };
export type Sold = { policy: string; on: string };
export type Books = { covers: Cover[]; cash: Cash[]; losses: Loss[]; leads: Lead[]; sold: Sold[] };

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const first = (...ds: (string | null | undefined)[]) => ds.filter(Boolean).sort()[0] as string;
const last = (...ds: string[]) => ds.sort()[ds.length - 1];
const running = (covers: Cover[], day: string) => covers.filter((c) => c.from <= day && day < c.to);
/** What cover costs for a year, counting only cover that runs on that day. */
export const inForce = (covers: Cover[], day: string) => sum(running(covers, day).map((c) => c.annual));
/** Premium for the days already covered. `to` is not included. */
export const earned = (covers: Cover[], from: string, to: string) =>
  Math.round(sum(covers.map((c) => (c.annual * Math.max(0, daysBetween(last(c.from, from), first(c.to, to)))) / c.termDays)));

/** Whole weeks ending today, or calendar months ending with this one. */
export function buckets(period: Period, day: string) {
  const end = addDays(day, 1);
  if (period !== "12m") { const n = period === "4w" ? 4 : 12; return Array.from({ length: n }, (_, i) => ({ from: addDays(end, -7 * (n - i)), to: addDays(end, -7 * (n - i - 1)) })); }
  const [y, m] = day.split("-").map(Number), month = (i: number) => new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 10);
  return Array.from({ length: 12 }, (_, i) => ({ from: month(i), to: i === 11 ? end : month(i + 1) }));
}

export function measure(b: Books, day: string, period: Period) {
  const parts = buckets(period, day), from = parts[0].from, to = parts[parts.length - 1].to, before = addDays(from, -daysBetween(from, to));
  const within = <T extends { on: string }>(xs: T[], a: string, z: string) => xs.filter((x) => x.on >= a && x.on < z);
  const span = (a: string, z: string) => {
    const cash = within(b.cash, a, z), policies = new Set(within(b.sold, a, z).map((s) => s.policy));
    const claims = sum(within(b.losses, a, z).filter((l) => l.status !== "Declined").map((l) => l.estimate)), premium = earned(b.covers, a, z);
    return { kept: sum(cash.map((c) => c.amount)), refunds: -sum(cash.filter((c) => c.amount < 0).map((c) => c.amount)), policies: policies.size, claims, open: sum(within(b.losses, a, z).filter((l) => l.status === "New" || l.status === "Reviewing").map((l) => l.estimate)), earned: premium, claimShare: premium ? claims / premium : null };
  };
  const now = running(b.covers, day), leads = b.leads.filter((l) => l.started >= from && l.started < to);
  const rate = (ls: Lead[]) => ({ started: ls.length, bought: ls.filter((l) => l.bought).length });
  return {
    from, before,
    premium: sum(now.map((c) => c.annual)), businesses: new Set(now.map((c) => c.customer)).size,
    byCover: (Object.keys(PRODUCTS) as ProductKey[]).map((k) => ({ product: k, name: PRODUCTS[k].label, annual: sum(now.filter((c) => c.product === k).map((c) => c.annual)) })).sort((x, y) => y.annual - x.annual),
    now: span(from, to), prior: span(before, from),
    sales: rate(leads), sources: [...new Set(leads.map((l) => l.source))].sort().map((name) => ({ name, ...rate(leads.filter((l) => l.source === name)) })),
    line: Array.from({ length: daysBetween(from, to) }, (_, i) => addDays(from, i)).map((d) => ({ day: d, value: inForce(b.covers, d) })),
    money: parts.map((p) => ({ ...p, value: sum(within(b.cash, p.from, p.to).filter((c) => c.amount > 0).map((c) => c.amount)) })),
  };
}
export type Metrics = ReturnType<typeof measure>;

export async function books(all: Row[]): Promise<Books> {
  const [covers, cash, losses] = await Promise.all([
    query("select v.*, p.customer_id, p.start_date, p.end_date, p.cancelled_on, p.rated_from from coverages v join policies p on p.id=v.policy_id where p.status in ('active','cancelled')"),
    query("select type, amount, created_at from ledger where type in ('payment','refund')"),
    query("select estimate, status, created_at from claims"),
  ]);
  return {
    covers: covers.map((c) => ({ policy: c.policy_id, customer: c.customer_id, product: c.product, annual: c.annual, from: c.effective_date, to: first(c.ended_on, c.cancelled_on, c.end_date), termDays: daysBetween(c.rated_from ?? c.start_date, c.end_date) })),
    cash: cash.map((c) => ({ on: c.created_at.slice(0, 10), amount: -c.amount })),
    losses: losses.map((l) => ({ on: l.created_at.slice(0, 10), estimate: l.estimate, status: l.status })),
    leads: all.filter((c) => c.quotes.length).map((c) => ({ started: c.quotes[0].created_at.slice(0, 10), bought: c.quotes.some((q: Row) => q.status === "bought"), source: c.broker ?? "Direct" })),
    sold: all.flatMap((c) => c.policies.filter((p: Row) => !p.renews).map((p: Row) => ({ policy: p.id, on: p.created_at.slice(0, 10) }))),
  };
}

export const RENEW_SOON = 60;
export const endingSoon = (p: Row, day = today()) => p.status === "active" && !p.renewed && p.end_date > day && p.end_date <= addDays(day, RENEW_SOON);
export async function dashboard(period: Period) {
  const day = today(), all = await customers();
  const [b, changes, reviews, claims] = await Promise.all([books(all), changesToCheck(), quotesToReview(), query("select count(*)::int as n from claims where status in ('New','Reviewing')")]);
  const policies = all.flatMap((c) => c.policies as Row[]), owing = policies.filter((p) => p.balance > 0), refunds = policies.filter((p) => p.balance < 0);
  return {
    ...measure(b, day, period),
    todo: { checks: changes.length + reviews.length, claims: claims[0].n as number,
      owing: { n: owing.length, amount: sum(owing.map((p) => p.balance)) }, refunds: { n: refunds.length, amount: -sum(refunds.map((p) => p.balance)) },
      ending: policies.filter((p) => endingSoon(p, day)).length,
      quotes: { n: all.filter((c) => c.waiting).length, amount: sum(all.map((c) => c.waiting)) } },
  };
}
