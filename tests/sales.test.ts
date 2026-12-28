import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const s = await import("../lib/services.ts");
const v = await import("../lib/sales.ts");
const { query } = await import("../lib/db.ts");
const { addDays } = await import("../lib/pricing.ts");
const { totalFor, linesFor } = await import("../lib/quote.ts");

let n = 0;
const start = () => v.startQuote({ trade: "Skin and laser studio", business: "Test Skin", owner: "Tee", email: `t${n++}@example.com` });
const place = { street: "1 Main", city: "Oakland", state: "CA", zip: "94607", tenure: "rent" as const };
const values = { property: 12_000_000, equipmentName: "Laser machine", equipment: 4_000_000, start: s.today(), sprinklers: "yes" as const, claims: "no" as const };
async function priced(over = {}) {
  const q = await start();
  await v.saveStep(q.quoteId, 1, place, "Customer");
  await v.saveStep(q.quoteId, 2, { covers: ["studio", "device"] }, "Customer");
  await v.saveStep(q.quoteId, 3, { ...values, ...over }, "Customer");
  return q;
}
const payFor = async (pid: string, ok = true) => { const id = (await s.startPayment(pid, "")).split("/").pop()!; await s.settle(id, ok ? "succeeded" : "failed"); };
await v.ensureSample();

test("a quote becomes a policy only when it is paid", async () => {
  const q = await priced(), pid = await v.buyQuote(q.quoteId, "Customer");
  assert.equal((await s.listPolicies(q.customerId)).length, 0);
  await payFor(pid, false);
  assert.equal((await v.getQuote(q.quoteId))!.status, "open");
  await payFor(pid);
  assert.equal((await v.getQuote(q.quoteId))!.status, "bought");
  const [p] = await s.listPolicies(q.customerId);
  assert.equal(p.premium, 290_000);
  assert.equal(p.balance, 0);
  await assert.rejects(v.buyQuote(q.quoteId, "Customer"), /already been used/);
});
test("the price shown is the price charged", async () => {
  const q = await priced({ sprinklers: "no" }), x = (await v.getQuote(q.quoteId))!;
  assert.equal(totalFor(x.answers), 156_000 + 146_000);
  const pid = await v.buyQuote(q.quoteId, "Customer");
  assert.equal((await s.getPolicy(pid))!.balance, totalFor(x.answers));
});
test("changing answers after going to pay replaces the old bill", async () => {
  const q = await priced(), old = await v.buyQuote(q.quoteId, "Customer");
  await v.saveStep(q.quoteId, 3, { ...values, property: 6_000_000 }, "Customer");
  const pid = await v.buyQuote(q.quoteId, "Customer");
  await assert.rejects(s.startPayment(old, ""), /changed/);
  assert.equal((await s.getPolicy(pid))!.balance, 218_000);
});
test("two quotes: buying one closes the other", async () => {
  const q = await priced(), other = await v.copyQuote(q.quoteId, "Bigger", "Customer");
  await payFor(await v.buyQuote(q.quoteId, "Customer"));
  assert.equal((await v.getQuote(other))!.status, "closed");
});
test("moving the start from the 27th to the 20th adds seven days at the same daily price", async () => {
  const q = await priced(), pid = await v.buyQuote(q.quoteId, "Customer");
  await payFor(pid);
  const back = addDays(s.today(), -7);
  await assert.rejects(s.correctStart(pid, back, "Delivery note", { actor: "Customer" }), /damaged/);
  await s.correctStart(pid, back, "Delivery note", { actor: "Customer", noLosses: true });
  const p = (await s.getPolicy(pid))!, days = 7;
  const term = (Date.parse(p.policy.end_date) - Date.parse(s.today())) / 864e5;
  const each = (a: number) => Math.floor((2 * a * (term + days) + term) / (2 * term)) - a;
  assert.equal(p.balance, each(144_000) + each(146_000));
  if (term === 365) assert.equal(p.balance, 5_562);
  assert.equal(p.ledger.filter((l) => l.type === "charge").length, 2);
  assert.ok((await v.changesToCheck()).some((c) => c.policy_id === pid));
  await s.correctStart(pid, s.today(), "Changed back", { noLosses: true });
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("start dates can only go back so far", async () => {
  const q = await priced(), pid = await v.buyQuote(q.quoteId, "Customer");
  await payFor(pid);
  await assert.rejects(s.correctStart(pid, addDays(s.today(), -31), "x", { noLosses: true }), /must be between/);
});
test("past claims wait for an underwriter", async () => {
  const q = await priced({ claims: "yes" });
  await assert.rejects(v.buyQuote(q.quoteId, "Customer"), /still checking/);
  await v.reviewQuote(q.quoteId, "approved");
  await v.buyQuote(q.quoteId, "Customer");
  await v.saveStep(q.quoteId, 3, { ...values, claims: "yes", property: 20_000_000 }, "Customer");
  await assert.rejects(v.buyQuote(q.quoteId, "Customer"), /still checking/);
});
test("one email is a customer or a broker, never both", async () => {
  const t = { trade: "Hair salon", business: "X", owner: "Y" };
  await assert.rejects(v.startQuote({ ...t, email: "DANA@bayside.example" }), /broker account/);
  await assert.rejects(v.startQuote({ ...t, email: "amara@example.com" }), /already have an account/);
});
test("umbrella needs general liability", async () => {
  const q = await start();
  await assert.rejects(v.saveStep(q.quoteId, 2, { covers: ["studio"] }, "Customer"), /earlier steps/);
  await v.saveStep(q.quoteId, 1, place, "Customer");
  await v.saveStep(q.quoteId, 2, { covers: ["studio", "umbrella"] }, "Customer");
  assert.deepEqual((await v.getQuote(q.quoteId))!.answers.covers, ["studio"]);
  assert.equal(linesFor({ covers: ["liability", "umbrella"] }).length, 2);
});
test("a loss must fall inside the cover", async () => {
  const [p] = await query("select p.*, c.id as cov from policies p join customers k on k.id=p.customer_id join coverages c on c.policy_id=p.id where k.email='amara@example.com' and c.product='device'");
  await assert.rejects(v.reportLoss({ policyId: p.id, coverageId: p.cov, on: addDays(s.today(), -40), what: "Fell", estimate: 1000 }), /outside it/);
  assert.match(await v.reportLoss({ policyId: p.id, coverageId: p.cov, on: s.today(), what: "Fell", estimate: 1000 }), /^C-/);
});
test("sample data is added once, and the funnel adds up", async () => {
  const before = (await v.customers()).length;
  await v.ensureSample();
  assert.equal((await v.customers()).length, before);
  await v.resetAll();
  const list = await v.customers(), f = v.funnel(list);
  assert.equal(f.started, f.bought + f.steps.reduce((t, x) => t + x.stopped, 0));
  assert.equal(f.worst.name, "Values");
  assert.equal(list.filter((c) => c.broker === "Bayside Brokers").length, 5);
});
