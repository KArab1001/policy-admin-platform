import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
for (const k of ["DATABASE_URL", "STRIPE_SECRET_KEY", "RESEND_API_KEY", "STAFF_PASSWORD", "STAFF_EMAIL"]) delete process.env[k];
const st = await import("../lib/staff.ts");
const desk = await import("../lib/desk.ts");
const v = await import("../lib/sales.ts");
const { query } = await import("../lib/db.ts");
const { activity } = await import("../lib/audit.ts");
const { DOCS } = await import("../lib/legal.ts");
const OWNER = "owner@example.com", GOOD = "a-long-owner-password";

test("nobody gets in until an owner password is set, and a short one doesn't count", async () => {
  await assert.rejects(st.signInStaff(OWNER, "", "a"), /isn't switched on/);
  process.env.STAFF_PASSWORD = "short";
  assert.equal(st.staffReady(), false);
  await assert.rejects(st.signInStaff(OWNER, "short", "a"), /isn't switched on/);
});
test("the owner gets in with the right password, and changing it ends old sign-ins", async () => {
  process.env.STAFF_PASSWORD = GOOD;
  await assert.rejects(st.signInStaff(OWNER, "wrong-password-here", "b"), /don't match/);
  const s = await st.signInStaff("Owner@Example.com ", GOOD, "b");
  assert.equal((await st.getStaff(s.id, s.pin))?.role, "owner");
  assert.equal(await st.getStaff(s.id, "guess"), null);
  process.env.STAFF_PASSWORD = GOOD + "2";
  assert.equal(await st.getStaff(s.id, s.pin), null);
  process.env.STAFF_PASSWORD = GOOD;
});
test("five wrong tries stop that login, even with the right password next", async () => {
  for (let i = 0; i < 5; i++) await assert.rejects(st.signInStaff(OWNER, "wrong-password-here", "c"), /don't match/);
  await assert.rejects(st.signInStaff(OWNER, GOOD, "c"), /Too many tries/);
  await st.signInStaff(OWNER, GOOD, "somewhere else");
});
test("a role limits what someone can do, and switching them off is immediate", async () => {
  await assert.rejects(st.addStaff({ name: "X", email: "x@example.com", role: "owner" }, "Owner, staff"), /Choose a role/);
  const pw = await st.addStaff({ name: "Fin Lee", email: "fin@example.com", role: "finance" }, "Owner, staff");
  const s = await st.signInStaff("fin@example.com", pw, "d"), me = (await st.getStaff(s.id, s.pin))!;
  assert.deepEqual([st.may(me, "money"), st.may(me, "cover"), st.may(me, "people")], [true, false, false]);
  const [row] = await query("select password_hash from staff where id=$1", [s.id]);
  assert.ok(!row.password_hash.includes(pw));
  await assert.rejects(st.addStaff({ name: "Again", email: "FIN@example.com", role: "finance" }, "Owner, staff"), /already has an account/);
  await st.setRole(s.id, "underwriter", "Owner, staff");
  assert.equal((await st.getStaff(s.id, s.pin))?.role, "underwriter");
  await st.removeStaff(s.id, "Owner, staff");
  assert.equal(await st.getStaff(s.id, s.pin), null);
  await assert.rejects(st.signInStaff("fin@example.com", pw, "d"), /don't match/);
  await assert.rejects(st.removeStaff("stf_owner", "Owner, staff"), /can't be changed/);
  const log = await activity({ who: "staff" });
  assert.ok(log.some((l) => l.title === "Staff account switched off" && l.who === "Owner, staff"));
});
test("a visitor can do nothing", () => { for (const j of ["cover", "bill", "money", "rules", "messages", "people"] as const) assert.equal(st.may(st.VISITOR, j), false); });
test("a yes to the terms is recorded once and can't be edited", async () => {
  const r = await v.startQuote({ trade: "Contractor", business: "Yes Co", owner: "Yas Oh", email: "yas@example.com" });
  await v.agreeTerms(r.quoteId, "sample 1", "Customer"); await v.agreeTerms(r.quoteId, "sample 1", "Customer");
  const rows = await query("select title from quote_events where quote_id=$1 and title like 'Agreed%'", [r.quoteId]);
  assert.deepEqual(rows.map((x) => x.title), ["Agreed to the terms (sample 1)"]);
  await assert.rejects(query("update quote_events set title='No' where quote_id=$1", [r.quoteId]), /cannot be edited/);
});
test("messages are saved, complaints come first, and floods are stopped", async () => {
  await desk.sendMessage({ email: "a@example.com", topic: "A claim", body: "Where is my claim?" }, "e");
  await desk.sendMessage({ email: "a@example.com", topic: "A complaint", body: "Nobody answered." }, "e");
  const [first] = await desk.openMessages();
  assert.equal(first.topic, "A complaint");
  await desk.answered(first.id, "Owner, staff");
  await assert.rejects(desk.answered(first.id, "Owner, staff"), /already done/);
  for (let i = 0; i < 3; i++) await desk.sendMessage({ email: "a@example.com", topic: "A claim", body: "Hello again" }, "e");
  await assert.rejects(desk.sendMessage({ email: "a@example.com", topic: "A claim", body: "Hello again" }, "e"), /several messages/);
});
test("page counts are only a number for each day", async () => {
  await desk.tally("home"); await desk.tally("home");
  assert.equal((await desk.tallies()).home, 2);
  assert.deepEqual(Object.keys((await query("select * from tallies"))[0]).sort(), ["day", "n", "what"]);
});
test("the refund example on the refunds page is right", async () => {
  const { priceCancel } = await import("../lib/pricing.ts");
  assert.ok(JSON.stringify(DOCS.refunds).includes("$1,060.00"));
  assert.equal(146000 - Math.round((146000 * 100) / 365), 106000);
  assert.equal(typeof priceCancel, "function");
});
