import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const s = await import("../lib/services.ts");
const { query } = await import("../lib/db.ts");
const { addDays } = await import("../lib/pricing.ts");

const pay = async (pid: string) => { const id = (await s.startPayment(pid, "")).split("/").pop()!; await s.settle(id, "succeeded"); return id; };
const amara = async () => { await s.resetDemo(); return (await s.listPolicies()).find((p) => p.business === "Amara Skin Studio")!.id as string; };

test("Corgi's scenario: correct a paid date, keep the original, owe the difference", async () => {
  const pid = await amara();
  let v = (await s.getPolicy(pid))!;
  assert.equal(v.balance, 0);
  const laser = v.coverages[1], original = v.ledger.find((l) => l.coverage_id === laser.id)!;
  await s.correctDate(pid, laser.id, addDays(laser.effective_date, -7), "Delivery note", { noLosses: true });
  v = (await s.getPolicy(pid))!;
  assert.equal(v.balance, v.coverages[1].billed - original.amount);
  assert.ok(v.balance >= 2_790 && v.balance <= 2_810);
  assert.deepEqual(v.ledger.find((l) => l.id === original.id), original);
  // A second change is measured from the corrected bill, not the original.
  await s.correctDate(pid, laser.id, laser.effective_date, "Changed back", { noLosses: true });
  assert.equal((await s.getPolicy(pid))!.balance, 0);
});
test("the same payment message twice counts once", async () => {
  const pid = await amara(), laser = (await s.getPolicy(pid))!.coverages[1];
  await s.correctDate(pid, laser.id, addDays(laser.effective_date, -7), "x", { noLosses: true });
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
  await assert.rejects(s.sendRefund(pid), /no refund due/);
  await assert.rejects(s.cancelPolicy(pid, v0.policy.start_date, "again"), /already cancelled/);
});
test("cancelling an unpaid policy leaves only the days used to pay", async () => {
  const pid = await s.issuePolicy({ business: "T", owner: "T", email: "t@example.com", start: s.today(), insuredValue: 5_000_000 });
  await s.cancelPolicy(pid, addDays(s.today(), 10), "Moved");
  assert.ok((await s.getPolicy(pid))!.balance > 0);
  await assert.rejects(s.sendRefund(pid), /no refund due/);
});
test("the database itself refuses to edit history", async () => {
  await amara();
  await assert.rejects(query("update ledger set amount=1"), /cannot be edited/);
});
test("dates outside the policy are refused", async () => {
  const pid = await amara(), v = (await s.getPolicy(pid))!;
  await assert.rejects(s.correctDate(pid, v.coverages[1].id, addDays(v.policy.start_date, -1), "x", { noLosses: true }), /must be between/);
});
