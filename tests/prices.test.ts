import test from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
const { query } = await import("../lib/db.ts");
const s = await import("../lib/services.ts");
const v = await import("../lib/sales.ts");
const p = await import("../lib/prices.ts");
const { BASE, addDays } = await import("../lib/pricing.ts");
const { quoteTotal } = await import("../lib/quote.ts");
const { may } = await import("../lib/staff.ts");
const UP = { ...BASE, property: 150, auto: 400 };
const live = async (r: typeof BASE, from = s.today()) => { await p.saveDraft(r, "Repairs cost more", "Uma, staff"); const d = (await p.nextList())!; return p.approveList(d.id, d.updated_at, from, true, "Owner, staff"); };
await v.resetAll("Test");
const policies = () => query("select id, rate_bps, annual, insured_value from coverages order by id");

test("a draft changes nothing until it's approved, and a stale page can't approve it", async () => {
  await p.saveDraft(UP, "Repairs cost more", "Uma, staff");
  assert.deepEqual(await p.liveRates(), BASE);
  const d = (await p.nextList())!;
  await new Promise((r) => setTimeout(r, 5));
  await p.saveDraft({ ...UP, cyber: 40 }, "Cyber too", "Uma, staff");
  await assert.rejects(p.approveList(d.id, d.updated_at, s.today(), true, "Owner, staff"), /updated by another user/);
  await assert.rejects(p.approveList(d.id, (await p.nextList())!.updated_at, s.today(), false, "Owner, staff"), /Confirm that/);
  await p.dropList(d.id, "Uma, staff");
  assert.equal(await p.nextList(), null);
  assert.deepEqual(await p.liveRates(), BASE);
});
test("bad percentages and unchanged prices are refused", async () => {
  const typed = (over: Record<string, string>) => p.readRates((k) => over[k] ?? "1.25");
  assert.equal(typed({ cyber: "0.29" }).cyber, 29);
  for (const bad of ["", "abc", "-1", "1.234", "0", "25", "1e1"]) assert.throws(() => typed({ property: bad }), s.UserError, bad);
  await assert.rejects(p.saveDraft(BASE, "Nothing", "Uma, staff"), /No rates were changed/);
});
test("a new price reaches new sales, and never a sold policy or a held quote", async () => {
  const before = await policies();
  const [held] = await query("select id from quotes where status='open' and step>=3 and review='none' and expires_on>=$1 and policy_id is null and (answers->>'start')>=$1 and answers->'covers' ? 'property' limit 1", [s.today()]);
  assert.ok(held);
  const was = quoteTotal((await v.getQuote(held.id))!);
  await live(UP);
  assert.deepEqual(await p.liveRates(), UP);
  assert.deepEqual(await policies(), before);
  assert.equal(quoteTotal((await v.getQuote(held.id))!), was);
  const policyId = await v.buyQuote(held.id, "Broker");
  const sold = await query("select sum(annual)::int as n from coverages where policy_id=$1", [policyId]);
  assert.equal(sold[0].n, was);
  // Changing a sold cover's amount keeps the rate it was sold at. Adding a new one uses today's.
  const [c] = await query("select c.* from coverages c join policies p on p.id=c.policy_id where p.status='active' and c.product='property' and c.ended_on is null and c.effective_date<=$1 and p.end_date>$2 limit 1", [s.today(), addDays(s.today(), 5)]);
  await s.changeCover(c.policy_id, c.id, { from: s.today(), reason: "More stock", insuredValue: c.insured_value + 100_000 });
  assert.equal((await query("select rate_bps from coverages where replaces=$1", [c.id]))[0].rate_bps, c.rate_bps);
  await assert.rejects(s.addCoverage(c.policy_id, { product: "auto", name: "Van", insuredValue: 4_000_000, from: s.today(), rate: BASE.auto }), /rate for this coverage has changed/);
  await s.addCoverage(c.policy_id, { product: "auto", name: "Van two", insuredValue: 4_000_000, from: s.today(), rate: UP.auto });
  assert.equal((await query("select rate_bps from coverages where name='Van two'"))[0].rate_bps, UP.auto);
});
test("a price can wait for its day, blocks a second change, and can be withdrawn", async () => {
  await live({ ...UP, cyber: 45 }, addDays(s.today(), 10));
  assert.equal((await p.liveRates()).cyber, BASE.cyber);
  await assert.rejects(p.saveDraft(BASE, "Another", "Uma, staff"), /already scheduled/);
  const w = (await p.nextList())!;
  // Pretend the day has come. Nobody has to press anything.
  await query("update price_lists set live_from=$1 where id=$2", [s.today(), w.id]);
  assert.equal((await p.liveRates()).cyber, 45);
  await assert.rejects(p.dropList(w.id, "Owner, staff"), /no longer pending/);
});
test("an approved price list can't be edited, even in the database", async () => {
  await assert.rejects(query("update price_lists set rates=$1 where version=1", [JSON.stringify(UP)]), /cannot be edited/);
});
test("underwriters write prices, only the owner approves, and it's all in the activity log", async () => {
  assert.deepEqual((["owner", "underwriter", "finance", "visitor"] as const).map((role) => [may({ role }, "prices"), may({ role }, "rules")]), [[true, true], [true, false], [false, false], [false, false]]);
  assert.equal((await query("select 1 from audit where title='Rate list approved'")).length, 2);
});
