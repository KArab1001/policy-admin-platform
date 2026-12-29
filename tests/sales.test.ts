import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const s = await import("../lib/services.ts");
const v = await import("../lib/sales.ts");
const { query } = await import("../lib/db.ts");
const { addDays } = await import("../lib/pricing.ts");
const { inviteCode, readInvite } = await import("../lib/share.ts");
const { quoteTotal, quoteLines } = await import("../lib/quote.ts");

let n = 0;
const start = () => v.startQuote({ trade: "Contractor", business: "Test Co", owner: "Tee", email: `t${n++}@example.com` });
const place = { street: "1 Main", city: "Oakland", state: "CA", zip: "94607", tenure: "rent" as const };
const values = { property: 12_000_000, vehicleName: "Delivery van", vehicle: 4_000_000, start: s.today(), sprinklers: "yes" as const, claims: "no" as const };
async function priced(over = {}) {
  const q = await start();
  await v.saveStep(q.quoteId, 1, place, "Customer");
  await v.saveStep(q.quoteId, 2, { covers: ["property", "auto"] }, "Customer");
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
  assert.equal(quoteTotal(x), 156_000 + 146_000);
  const pid = await v.buyQuote(q.quoteId, "Customer");
  assert.equal((await s.getPolicy(pid))!.balance, quoteTotal(x));
});
test("changing answers after going to pay replaces the old bill", async () => {
  const q = await priced(), old = await v.buyQuote(q.quoteId, "Customer");
  await v.saveStep(q.quoteId, 3, { ...values, property: 6_000_000 }, "Customer");
  const pid = await v.buyQuote(q.quoteId, "Customer");
  await assert.rejects(s.startPayment(old, ""), /was updated/);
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
  await assert.rejects(v.buyQuote(q.quoteId, "Customer"), /still in underwriting/);
  await v.reviewQuote(q.quoteId, "approved");
  await v.buyQuote(q.quoteId, "Customer");
  await v.saveStep(q.quoteId, 3, { ...values, claims: "yes", property: 20_000_000 }, "Customer");
  await assert.rejects(v.buyQuote(q.quoteId, "Customer"), /still in underwriting/);
});
test("one email is a customer or a broker, never both", async () => {
  const t = { trade: "Restaurant", business: "X", owner: "Y" };
  await assert.rejects(v.startQuote({ ...t, email: "DANA@bayside.example" }), /broker account/);
  await assert.rejects(v.startQuote({ ...t, email: "amara@example.com" }), /already exists/);
});
test("all five kinds of insurance can be quoted on one policy", async () => {
  const q = await start(), covers = ["property", "liability", "auto", "workers", "cyber"] as const;
  await assert.rejects(v.saveStep(q.quoteId, 2, { covers: ["property"] }, "Customer"), /earlier steps/);
  await v.saveStep(q.quoteId, 1, place, "Customer");
  await v.saveStep(q.quoteId, 2, { covers: [...covers, "umbrella" as any] }, "Customer");
  assert.deepEqual((await v.getQuote(q.quoteId))!.answers.covers, covers);
  const all = { ...values, payroll: 20_000_000, liability: 100_000_000, cyber: 25_000_000 };
  await assert.rejects(v.saveStep(q.quoteId, 3, { ...all, cyber: 1 }, "Customer"), /cyber limit/);
  await v.saveStep(q.quoteId, 3, all, "Customer");
  assert.deepEqual(quoteLines((await v.getQuote(q.quoteId))!).map((l) => l.annual), [144_000, 50_000, 146_000, 300_000, 75_000]);
});
test("a broker can issue a policy, and the customer owes the premium", async () => {
  const q = await priced(), other = await v.copyQuote(q.quoteId, "Other", "Leo Park");
  const pid = await v.buyQuote(q.quoteId, "Leo Park", true), p = (await s.getPolicy(pid))!;
  assert.equal(p.policy.status, "active");
  assert.equal(p.balance, 290_000);
  assert.equal((await v.getQuote(q.quoteId))!.status, "bought");
  assert.equal((await v.getQuote(other))!.status, "closed");
  await assert.rejects(v.buyQuote(q.quoteId, "Leo Park", true), /already been used/);
  await payFor(pid);
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("issuing still needs an underwriter after a past claim", async () => {
  const q = await priced({ claims: "yes" });
  await assert.rejects(v.buyQuote(q.quoteId, "Leo Park", true), /still in underwriting/);
});
test("a loss must fall inside the cover", async () => {
  const [p] = await query("select p.*, c.id as cov from policies p join customers k on k.id=p.customer_id join coverages c on c.policy_id=p.id where k.email='amara@example.com' and c.product='auto'");
  await assert.rejects(v.reportLoss({ policyId: p.id, coverageId: p.cov, on: addDays(s.today(), -40), what: "Fell", estimate: 1000 }), /outside that period/);
  assert.match(await v.reportLoss({ policyId: p.id, coverageId: p.cov, on: s.today(), what: "Fell", estimate: 1000 }), /^C-/);
});
test("sample data is added once, and the funnel adds up", async () => {
  const before = (await v.customers()).length;
  await v.ensureSample();
  assert.equal((await v.customers()).length, before);
  await v.resetAll();
  const list = await v.customers(), f = v.funnel(list);
  assert.equal(f.started, f.bought + f.steps.reduce((t, x) => t + x.stopped, 0));
  assert.equal(f.worst.name, "Limits");
  assert.equal(list.filter((c) => c.broker === "Bayside Brokers").length, 5);
});
test("only quotes that can be paid for today count as ready to buy", async () => {
  await v.resetAll();
  const by = async (name: string) => (await v.customers()).find((c) => c.business === name)!;
  assert.ok((await by("Peach and Co")).ready > 0);
  assert.equal((await by("Maple Lane Deli")).ready, 0);
  assert.equal((await by("Copper Room Grill")).ready, 0);
  await query("update quotes set expires_on='2020-01-01' where customer_id=$1", [(await by("Peach and Co")).id]);
  assert.equal((await by("Peach and Co")).ready, 0);
});
test("a reset clears the message log too", async () => {
  await query("insert into integration_log (provider, mode, action, status, detail, created_at) values ('resend','simulated','email','not sent','Old name','2026-01-01')");
  await v.resetAll();
  assert.equal((await query("select 1 from integration_log where detail='Old name'")).length, 0);
});
test("a claim moves forward one step at a time", async () => {
  const [p] = await query("select p.*, c.id as cov from policies p join customers k on k.id=p.customer_id join coverages c on c.policy_id=p.id where k.email='amara@example.com' and c.product='auto'");
  await v.reportLoss({ policyId: p.id, coverageId: p.cov, on: s.today(), what: "Bumped", estimate: 1000 });
  const [k] = await v.listClaims(p.id);
  await assert.rejects(v.moveClaim(k.id, "Approved"), /already changed/);
  await v.moveClaim(k.id, "Reviewing");
  await v.moveClaim(k.id, "Approved");
  await assert.rejects(v.moveClaim(k.id, "Declined"), /already changed/);
  assert.equal((await v.listClaims(p.id))[0].status, "Approved");
});
test("staff, brokers and customers see the same annual premium, and only a broker's policy names a broker", async () => {
  const direct = new Set<string>(), brokers = new Set((await query("select name from broker_users")).map((u) => u.name));
  for (const p of await s.listPolicies()) {
    const view = (await s.getPolicy(p.id))!;
    assert.equal(p.premium, view.coverages.filter((c) => !c.ended_on).reduce((n, c) => n + c.annual, 0));
    if (p.broker_id) continue;
    direct.add(p.business);
    for (const e of [...view.events, ...view.ledger]) assert.ok(e.actor !== "Broker" && !brokers.has(e.actor), `${p.business}: ${e.actor}`);
  }
  assert.ok(direct.has("Amara Foods"));
});
test("a new quote starts with nothing chosen for the customer", async () => {
  const [q] = await query("select answers from quotes where id=$1", [(await start()).quoteId]);
  assert.deepEqual(q.answers, {});
});

test("a client invited by a broker answers the questions, buys, and stays with that broker", async () => {
  const [leo] = await query("select u.*, b.name as broker, b.commission_bps from broker_users u join brokers b on b.id=u.broker_id where u.name='Leo Park'");
  let sent = "";
  const r = await v.inviteClient({ trade: "Contractor", business: "Invited Co", owner: "Ivy", email: "ivy@example.com" }, leo as any, (id) => (sent = inviteCode(id)));
  assert.equal(readInvite(sent), r.quoteId);
  assert.equal(readInvite(sent.replace(/.$/, (c) => (c === "A" ? "B" : "A"))), null);
  assert.equal(readInvite(inviteCode("other").replace("other", r.quoteId)), null);
  await v.saveStep(r.quoteId, 1, place, "Ivy");
  await v.saveStep(r.quoteId, 2, { covers: ["property", "auto"] }, "Ivy");
  await v.saveStep(r.quoteId, 3, values, "Ivy");
  await payFor(await v.buyQuote(r.quoteId, "Ivy"));
  const mine = (await v.customers({ brokerId: leo.broker_id, agentId: leo.id })).find((c) => c.id === r.customerId)!;
  assert.equal(mine.active.length, 1);
  assert.equal(mine.collected, 290_000);
});
