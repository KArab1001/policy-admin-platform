import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL; delete process.env.STRIPE_SECRET_KEY; delete process.env.RESEND_API_KEY;
const { compare } = await import("../lib/checks.ts");
const s = await import("../lib/services.ts");
const { workQueue, moneyCheck } = await import("../lib/operations.ts");

test("matching records pass", () => {
  assert.equal(compare("payment", { status: "succeeded", amount: 2800, posted: 2800 }, { paid: true, amount: 2800 }), null);
  assert.equal(compare("payment", { status: "expired", amount: 2800, posted: null }, { paid: false, amount: 2800 }), null);
});
test("every kind of mismatch is caught", () => {
  assert.match(compare("payment", { status: "pending", amount: 2800, posted: null }, { paid: true, amount: 2800 })!, /isn't on the statement/);
  assert.match(compare("payment", { status: "succeeded", amount: 2800, posted: 2800 }, { paid: true, amount: 2700 })!, /recorded \$27\.00/);
  assert.match(compare("refund", { status: "succeeded", amount: 2800, posted: 2800 }, { paid: false, amount: 2800 })!, /didn't go through/);
  assert.match(compare("payment", { status: "succeeded", amount: 2800, posted: null }, { paid: true, amount: 2800 })!, /missing/);
  assert.match(compare("payment", { status: "succeeded", amount: 2800, posted: 2800 }, null)!, /no record/);
});
test("the to-do list follows the money", async () => {
  await s.resetDemo();
  assert.deepEqual((await workQueue()).map((t) => [t.business, t.title]), [["Lash Theory", "Waiting for payment"]]);
  const amara = (await s.listPolicies()).find((p) => p.business === "Amara Skin Studio")!;
  await s.cancelPolicy(amara.id, s.today(), "Closing");
  const first = (await workQueue())[0];
  assert.equal(first.title, "Send a refund");
  assert.equal(first.urgent, true);
  await s.sendRefund(amara.id);
  assert.equal((await workQueue()).length, 1);
  assert.ok((await moneyCheck()).every((c) => c.problem === null));
});
