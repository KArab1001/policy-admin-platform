import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
for (const k of ["DATABASE_URL", "STRIPE_SECRET_KEY", "RESEND_API_KEY"]) delete process.env[k];
const v = await import("../lib/sales.ts");
const s = await import("../lib/services.ts");
const { query } = await import("../lib/db.ts");

test("a certificate goes on record once per holder, and only while the policy is active", async () => {
  await v.ensureSample();
  const [{ id }] = await query("select p.id from policies p join customers c on c.id=p.customer_id where c.email='amara@example.com'");
  await s.issueCertificate(id, "Harbor Properties", "Customer");
  const [e] = (await s.getPolicy(id))!.events.filter((x) => x.title === s.ISSUED);
  assert.deepEqual([e.detail, e.actor], ["Harbor Properties", "Customer"]);
  await assert.rejects(s.issueCertificate(id, "Harbor Properties", "Customer"), /already has a certificate/);
  await assert.rejects(s.issueCertificate(id, "", "Customer"), /certificate holder/);
  await s.cancelPolicy(id, s.today(), "Closed", "Test");
  await assert.rejects(s.issueCertificate(id, "Another Bank", "Customer"), /active policy/);
});

test("after cancelling, a customer can get a new quote from their last answers, but not a second policy at once", async () => {
  const [c] = await query("select c.id, p.id as pid from policies p join customers c on c.id=p.customer_id where p.status='active' and c.broker_id is null order by p.created_at limit 1");
  await assert.rejects(v.requote(c.id, "Customer"), /already has a policy/);
  await s.cancelPolicy(c.pid, s.today(), "Closed", "Test");
  const q = (await v.getQuote(await v.requote(c.id, "Customer")))!, old = (await v.quotesFor(c.id)).find((x) => x.status === "bought");
  assert.deepEqual([q.status, q.step, q.answers.start, q.answers.claims], ["open", 0, undefined, undefined]);
  if (old) assert.deepEqual(q.answers.covers, old.answers.covers);
  assert.equal(await v.requote(c.id, "Customer"), q.id);
});
