import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const s = await import("../lib/services.ts");
const v = await import("../lib/sales.ts");
const ai = await import("../lib/ai.ts");
const m = await import("../lib/market.ts");
const { activity, toCsv } = await import("../lib/audit.ts");
const { tradeFrom } = await import("../lib/quote.ts");
const { query } = await import("../lib/db.ts");
const { addDays } = await import("../lib/pricing.ts");
await v.ensureSample();
const who = async (email: string) => (await query("select * from customers where email=$1", [email]))[0];
const person = async (email: string) => (await query("select * from broker_users where email=$1", [email]))[0] as any;
const amara = await who("amara@example.com"), rosa = await who("rosa@example.com"), dana = await person("dana@bayside.example"), leo = await person("leo@bayside.example");
let n = 0;
const place = { street: "1 Main", city: "Town", zip: "10001", tenure: "rent" as const };
async function quote(state: string, covers: any[]) {
  const q = await v.startQuote({ trade: "Professional office", business: `Test ${++n}`, owner: "Tee", email: `a${n}@example.com` });
  await v.saveStep(q.quoteId, 1, { ...place, state }, "Customer");
  await v.saveStep(q.quoteId, 2, { covers }, "Customer");
  await v.saveStep(q.quoteId, 3, { liability: 100_000_000, cyber: 25_000_000, start: s.today(), claims: "no" }, "Customer");
  return q.quoteId;
}
const call = (k: any, name: string, a = {}) => ai.answer(k, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: a } }) as Promise<any>;
const text = (r: any) => r.result.content[0].text as string;

test("a sale stops where the insurer or the cover isn't approved, and it's recorded", async () => {
  await assert.rejects(quote("FL", ["liability"]), /aren't approved to sell in Florida/);
  await assert.rejects(quote("NY", ["cyber"]), /New York is still reviewing Cyber/);
  assert.equal((await m.stopped()).length, 2);
  await quote("NY", ["liability"]);
});
test("a rule that changes after the quote still stops the sale", async () => {
  const id = await quote("TX", ["liability"]);
  await m.setRule("TX", "liability", "no");
  await assert.rejects(v.buyQuote(id, "Customer"), /isn't approved in Texas/);
  await m.setRule("TX", "liability", "yes");
  await v.buyQuote(id, "Customer");
  assert.match((await activity({ who: "staff", find: "Texas" }))[0].detail, /Not approved changed to Approved/);
});
test("a broker needs their own license, and renewing it is enough", async () => {
  const ny = await quote("NY", ["liability"]), tx = await quote("TX", ["liability"]);
  await assert.rejects(v.buyQuote(ny, dana.name, true, dana), /Dana Ruiz's New York license expired/);
  await assert.rejects(v.sendQuote(tx, leo.name, leo), /Leo Park has no Texas license/);
  await m.setLicense(dana.id, "NY", addDays(s.today(), 365));
  const pid = await v.buyQuote(ny, dana.name, true, dana);
  await assert.rejects(s.addCoverage(pid, { product: "cyber", name: "Cyber", insuredValue: 25_000_000, from: s.today() }, dana.name, dana), /reviewing Cyber/);
});
test("an AI key reads one customer, is never stored, and stops when it's switched off", async () => {
  const key = await ai.makeKey(amara, "Helper", false), k = (await ai.whoseKey(key))!;
  assert.ok(!JSON.stringify(await query("select * from ai_keys")).includes(key));
  assert.equal(await ai.whoseKey(key.slice(0, -1) + (key.endsWith("A") ? "B" : "A")), null);
  const seen = text(await call(k, "get_policy")) + text(await call(k, "get_bill"));
  assert.match(seen, /Amara Foods/);
  assert.ok(!/example\.com|Second Coat/.test(seen));
  assert.ok(!((await ai.answer(k, { jsonrpc: "2.0", id: 2, method: "tools/list" })) as any).result.tools.some((t: any) => t.name === "draft_claim"));
  assert.match(text(await call(k, "draft_claim")), /doesn't have that permission/);
  await assert.rejects(ai.dropKey(rosa, k.id), /already revoked/);
  await ai.dropKey(amara, k.id);
  assert.equal(await ai.whoseKey(key), null);
});
test("an AI drafts, the customer sends, and only once", async () => {
  const k = (await ai.whoseKey(await ai.makeKey(amara, "Drafter", true)))!, policy = JSON.parse(text(await call(k, "get_policy")));
  const [rp] = await s.listPolicies(rosa.id), theirs = (await s.getPolicy(rp.id))!.coverages[0].id, on = addDays(s.today(), -5);
  const loss = { coverageId: policy.covers[0].coverageId, on, what: "Burst pipe", estimate: 2500 };
  assert.match(text(await call(k, "draft_claim", { ...loss, coverageId: theirs })), /Select the coverage/);
  assert.match(text(await call(k, "draft_claim", { ...loss, on: "2020-01-01" })), /outside that period/);
  assert.match(text(await call(k, "draft_claim", { ...loss, estimate: "lots" })), /estimated loss/);
  assert.equal(JSON.parse(text(await call(k, "draft_claim", loss))).sent, false);
  const own = async () => (await v.listClaims()).filter((c) => c.customer_id === amara.id);
  assert.equal((await own()).length, 0);
  const [d] = await ai.draftsFor(amara.id), mine = { coverageId: d.coverage_id, on, what: "Burst pipe in the kitchen", estimate: 300_000 };
  await assert.rejects(ai.sendDraft(rosa.id, d.id, mine), /already been submitted/);
  await assert.rejects(ai.sendDraft(amara.id, d.id, { ...mine, what: " " }), /description of the loss/);
  const both = await Promise.allSettled([ai.sendDraft(amara.id, d.id, mine), ai.sendDraft(amara.id, d.id, mine)]);
  assert.equal(both.filter((x) => x.status === "fulfilled").length, 1);
  assert.deepEqual((await own()).map((c) => [c.what, c.estimate]), [["Burst pipe in the kitchen", 300_000]]);
  for (let i = 0; i < 5; i++) await call(k, "draft_claim", loss);
  assert.match(text(await call(k, "draft_claim", loss)), /already 5 drafts/);
  assert.equal((await activity({ who: "ai" }))[0].who, "AI: Drafter");
});
test("history can't be edited, and finding things treats symbols as plain text", async () => {
  for (const t of ["events", "quote_events", "audit"]) await assert.rejects(query(`update ${t} set title='x'`), /cannot be edited/);
  await assert.rejects(query("delete from audit"), /cannot be edited/);
  assert.equal((await activity({ find: "%" })).length, 0);
  assert.ok((await activity({ find: "crown builders" })).every((r) => r.business === "Crown Builders"));
  assert.match(toCsv([{ at: "t", who: "=HYPERLINK(1)", kind: "ai", title: 'a "b"', detail: "x", business: null, link: null }]), /"'=HYPERLINK\(1\)","AI","a ""b"""/);
});
test("what people type becomes a trade, or a request to choose", () => {
  assert.deepEqual(["I'm a plumber", "coffee shop", "Bookkeeper", "courier with two vans", "Retail shop", "my house"].map(tradeFrom), ["Contractor", "Restaurant", "Professional office", "Delivery company", "Retail shop", null]);
});
test("a reset puts the sample rules and licenses back", async () => {
  await m.setRule("CA", "auto", "no");
  await v.resetAll();
  assert.deepEqual(await m.blockedIn("CA"), []);
  assert.equal((await m.licenses()).length, 6);
  assert.ok((await activity({ who: "staff" })).some((r) => r.title === "Sample data reset"));
});

test("a broker quotes a client already in their book, and nobody else's", async () => {
  const leo = await person("leo@bayside.example"), dana = await person("dana@bayside.example"), omar = await person("omar@harbor.example");
  const [deli] = await query("select id from customers where business=$1", ["Maple Lane Deli"]) as any, [crown] = await query("select id from customers where business=$1", ["Crown Builders"]) as any;
  const made = await v.quoteClient(deli.id, leo);
  assert.equal((await query("select customer_id from quotes where id=$1", [made.quoteId]) as any)[0].customer_id, deli.id);
  await assert.rejects(v.quoteClient(deli.id, omar));
  await assert.rejects(v.quoteClient(crown.id, dana));
});
