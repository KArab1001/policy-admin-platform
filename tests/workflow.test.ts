import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const s = await import("../lib/services.ts");
const { query } = await import("../lib/db.ts");
const { addDays } = await import("../lib/pricing.ts");

const pay = async (pid: string) => { const id = (await s.startPayment(pid, "")).split("/").pop()!; await s.settle(id, "succeeded"); return id; };
const amara = async () => { await s.resetDemo(); return (await s.listPolicies()).find((p) => p.business === "Amara Foods")!.id as string; };

test("Corgi's scenario: correct a paid date, keep the original, owe the difference", async () => {
  const pid = await amara();
  let v = (await s.getPolicy(pid))!;
  assert.equal(v.balance, 0);
  const van = v.coverages[1], original = v.ledger.find((l) => l.coverage_id === van.id)!;
  await s.correctDate(pid, van.id, addDays(van.effective_date, -7), "Delivery note", { noLosses: true });
  v = (await s.getPolicy(pid))!;
  assert.equal(v.balance, v.coverages[1].billed - original.amount);
  assert.ok(v.balance >= 2_790 && v.balance <= 2_810);
  assert.deepEqual(v.ledger.find((l) => l.id === original.id), original);
  // A second change is measured from the corrected bill, not the original.
  await s.correctDate(pid, van.id, van.effective_date, "Changed back", { noLosses: true });
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("the same payment message twice counts once", async () => {
  const pid = await amara(), van = (await s.getPolicy(pid))!.coverages[1];
  await s.correctDate(pid, van.id, addDays(van.effective_date, -7), "x", { noLosses: true });
  const id = await pay(pid);
  assert.equal(await s.settle(id, "succeeded"), false);
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("a failed payment leaves the bill, and a retry works", async () => {
  const pid = await s.issuePolicy({ business: "T", owner: "T", email: "t@example.com", start: s.today(), insuredValue: 5_000_000 });
  const id = (await s.startPayment(pid, "")).split("/").pop()!;
  await s.settle(id, "failed");
  assert.equal((await s.getPolicy(pid))!.balance, 60_000);
  await pay(pid);
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("cancelling refunds across several payments, once", async () => {
  const pid = await amara(), v0 = (await s.getPolicy(pid))!;
  await s.cancelPolicy(pid, v0.policy.start_date, "Never opened");
  assert.equal((await s.getPolicy(pid))!.balance, -v0.payments.reduce((t, p) => t + p.amount, 0));
  await s.sendRefund(pid);
  const v = (await s.getPolicy(pid))!;
  assert.equal(v.balance, 0);
  assert.equal(v.payments.filter((p) => p.direction === "refund").length, 2);
  await assert.rejects(s.sendRefund(pid), /No refund is due/);
  await assert.rejects(s.cancelPolicy(pid, v0.policy.start_date, "again"), /already canceled/);
});
test("cancelling an unpaid policy leaves only the days used to pay", async () => {
  const pid = await s.issuePolicy({ business: "T", owner: "T", email: "t@example.com", start: s.today(), insuredValue: 5_000_000 });
  await s.cancelPolicy(pid, addDays(s.today(), 10), "Moved");
  assert.ok((await s.getPolicy(pid))!.balance > 0);
  await assert.rejects(s.sendRefund(pid), /No refund is due/);
});
test("the database itself refuses to edit history", async () => {
  await amara();
  await assert.rejects(query("update ledger set amount=1"), /cannot be edited/);
});
test("dates outside the policy are refused", async () => {
  const pid = await amara(), v = (await s.getPolicy(pid))!;
  await assert.rejects(s.correctDate(pid, v.coverages[1].id, addDays(v.policy.start_date, -1), "x", { noLosses: true }), /must be between/);
});
test("changing an amount charges only the days left, and keeps the first bill", async () => {
  const pid = await amara(), before = (await s.getPolicy(pid))!, van = before.coverages[1], t = s.today();
  await s.changeCover(pid, van.id, { from: t, insuredValue: 8_000_000, reason: "Bigger van" });
  const v = (await s.getPolicy(pid))!, left = (Date.parse(before.policy.end_date) - Date.parse(t)) / 864e5;
  const term = (Date.parse(before.policy.end_date) - Date.parse(before.policy.start_date)) / 864e5;
  assert.ok(Math.abs(v.balance - (146_000 * left) / term) <= 2);
  assert.deepEqual(v.ledger.slice(0, before.ledger.length), before.ledger);
  const now = v.coverages.find((c) => c.replaces === van.id)!;
  assert.equal(now.insured_value, 8_000_000);
  await assert.rejects(s.changeCover(pid, van.id, { from: t, insuredValue: 1_000_000, reason: "x" }), /no longer on this policy/);
  await assert.rejects(s.correctDate(pid, now.id, addDays(t, 1), "x"), /dates are fixed/);
  // Changing it straight back leaves nothing to pay.
  await s.changeCover(pid, now.id, { from: t, insuredValue: 4_000_000, reason: "Changed back" });
  assert.ok(Math.abs((await s.getPolicy(pid))!.balance) <= 1);
});
test("a changed policy can still move its start date, cancel and refund to zero", async () => {
  const pid = await amara(), v0 = (await s.getPolicy(pid))!, t = s.today(), start = v0.policy.start_date;
  await s.changeCover(pid, v0.coverages[0].id, { from: addDays(t, 5), insuredValue: 6_000_000, reason: "Less stock" });
  await assert.rejects(s.correctStart(pid, addDays(t, 6), "x"), /start before that/);
  const held = (await s.getPolicy(pid))!.balance;
  await s.correctStart(pid, addDays(start, -7), "Lease", { noLosses: true });
  const term = (Date.parse(v0.policy.end_date) - Date.parse(start)) / 864e5;
  assert.ok(Math.abs((await s.getPolicy(pid))!.balance - held - (144_000 * 7) / term) <= 1);
  await s.cancelPolicy(pid, t, "Closing");
  const v = (await s.getPolicy(pid))!, premium = v.ledger.filter((l) => !l.payment_id).reduce((n, l) => n + l.amount, 0);
  // 67 days of property at the old amount and 21 of the van. The new amount never started.
  assert.ok(Math.abs(premium - (144_000 * 67 + 146_000 * 21) / term) <= 2);
  assert.equal(v.coverages.find((c) => c.replaces)!.billed, 0);
  await s.sendRefund(pid);
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("cover can be added and removed, but never the last one", async () => {
  const pid = await amara(), t = s.today();
  await s.addCoverage(pid, { product: "cyber", name: "", insuredValue: 25_000_000, from: t });
  await assert.rejects(s.addCoverage(pid, { product: "cyber", name: "", insuredValue: 25_000_000, from: t }), /already on this policy/);
  await s.addCoverage(pid, { product: "auto", name: "Second van", insuredValue: 3_000_000, from: t });
  const live = async () => (await s.getPolicy(pid))!.coverages.filter((c) => !c.ended_on);
  assert.equal((await live()).length, 4);
  for (const c of (await live()).slice(1)) await s.changeCover(pid, c.id, { from: t, reason: "Not needed" });
  await assert.rejects(s.changeCover(pid, (await live())[0].id, { from: t, reason: "x" }), /cancel the policy instead/);
  await assert.rejects(s.changeCover(pid, (await live())[0].id, { from: addDays(t, -1), insuredValue: 1_000_000, reason: "x" }), /can start between/);
});
test("a payment link can only be sent while something is owed", async () => {
  const pid = await amara();
  await assert.rejects(s.sendBill(pid, "Dana Ruiz", "/signin"), /No balance is due/);
  await s.addCoverage(pid, { product: "cyber", name: "", insuredValue: 25_000_000, from: s.today() });
  await s.sendBill(pid, "Dana Ruiz", "/signin");
  assert.equal((await s.getPolicy(pid))!.events[0].title, "Payment link sent");
});
test("liability and cyber can only be added or changed to a limit we sell", async () => {
  const pid = await s.issuePolicy({ business: "L", owner: "L", email: "limits@example.com", start: s.today(), insuredValue: 5_000_000 }), t = s.today();
  await assert.rejects(s.addCoverage(pid, { product: "cyber", name: "", insuredValue: 30_000_000, from: t }), /Select a cyber limit/);
  await s.addCoverage(pid, { product: "cyber", name: "", insuredValue: 25_000_000, from: t });
  const cyber = (await s.getPolicy(pid))!.coverages.find((c: any) => c.product === "cyber")!;
  await assert.rejects(s.changeCover(pid, cyber.id, { from: t, insuredValue: 60_000_000, reason: "x" }), /Select a cyber limit/);
  await s.changeCover(pid, cyber.id, { from: t, insuredValue: 50_000_000, reason: "Contract" });
});
