import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const { buckets, dashboard, earned, inForce, measure } = await import("../lib/metrics.ts");
const s = await import("../lib/services.ts");
const v = await import("../lib/sales.ts");
const { addDays } = await import("../lib/pricing.ts");
const cover = (o = {}) => ({ policy: "p", customer: "c", product: "property" as const, annual: 365_00, from: "2026-01-01", to: "2027-01-01", termDays: 365, ...o });

test("cover counts from its first day and stops on the day it ends", () => {
  const c = [cover({ from: "2026-03-01", to: "2026-04-01" })];
  assert.deepEqual(["2026-02-28", "2026-03-01", "2026-03-31", "2026-04-01"].map((d) => inForce(c, d)), [0, 365_00, 365_00, 0]);
  assert.equal(earned(c, "2026-01-01", "2027-01-01"), 31_00);
  assert.equal(earned(c, "2026-03-30", "2026-03-31"), 1_00);
});
test("periods are whole weeks ending today, or calendar months", () => {
  const w = buckets("4w", "2026-12-28"), m = buckets("12m", "2026-02-10");
  assert.deepEqual([w.length, w[0].from, w[3].to], [4, "2026-12-01", "2026-12-29"]);
  assert.deepEqual([m.length, m[0].from, m[10].from, m[11].from, m[11].to], [12, "2025-03-01", "2026-01-01", "2026-02-01", "2026-02-11"]);
  for (const b of [w, m, buckets("12w", "2026-03-03")]) b.slice(1).forEach((x, i) => assert.equal(x.from, b[i].to));
});
test("each period counts only its own money, sales and claims", () => {
  const day = "2026-12-28", b = { covers: [cover()], cash: [{ on: day, amount: 500 }, { on: "2026-12-02", amount: -200 }, { on: "2026-11-30", amount: 900 }],
    losses: [{ on: day, estimate: 14_00, status: "New" }, { on: day, estimate: 99_00, status: "Declined" }], sold: [{ policy: "p", on: "2026-11-30" }],
    leads: [{ started: day, bought: true, source: "Direct" }, { started: day, bought: false, source: "Bayside" }, { started: "2026-01-01", bought: true, source: "Direct" }] };
  const m = measure(b, day, "4w");
  assert.deepEqual([m.now.kept, m.now.refunds, m.prior.kept, m.now.policies, m.prior.policies], [300, 200, 900, 0, 1]);
  assert.deepEqual([m.now.earned, m.now.claims, m.now.claimShare], [28_00, 14_00, 0.5]);
  assert.deepEqual([m.sales, m.sources.map((x) => x.name)], [{ started: 2, bought: 1 }, ["Bayside", "Direct"]]);
  assert.equal(m.money.reduce((n, x) => n + x.value, 0), 500);
});
test("the dashboard agrees with the policies behind it", async () => {
  await v.ensureSample();
  const d = await dashboard("12m"), ps = await s.listPolicies();
  assert.equal(d.businesses, ps.length);
  assert.equal(d.premium, d.byCover.reduce((n, c) => n + c.annual, 0));
  assert.equal(d.line.at(-1)!.value, d.premium);
  assert.equal(d.now.kept, ps.reduce((n, p) => n + p.collected, 0));
  assert.equal(d.todo.owing.amount, ps.reduce((n, p) => n + Math.max(0, p.balance), 0));
  await s.cancelPolicy(ps[0].id, addDays(s.today(), 1), "Closing");
  assert.equal((await dashboard("12m")).premium, d.premium);
  assert.equal(v.insured(await v.customers()), ps.length);
  await s.cancelPolicy(ps[1].id, s.today(), "Closing");
  assert.equal((await dashboard("12m")).businesses, ps.length - 1);
  assert.equal(v.insured(await v.customers()), ps.length - 1);
});
