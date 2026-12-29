import { test } from "node:test";
import assert from "node:assert/strict";
process.env.PGLITE_DIR = "memory://";
for (const k of ["DATABASE_URL", "STRIPE_SECRET_KEY", "RESEND_API_KEY"]) delete process.env[k];
const { sliceOf } = await import("../lib/line.ts");
const v = await import("../lib/sales.ts");
const s = await import("../lib/services.ts");
const { query } = await import("../lib/db.ts");

test("every piece is worth its line on the bill, for every sample policy and after every kind of change", async () => {
  await v.ensureSample();
  const pols = await query("select id from policies where status='active' order by created_at");
  assert.ok(pols.length >= 5);
  const t = s.today();
  // Change some of them in every way the product allows.
  const van = await s.addCoverage(pols[0].id, { product: "auto", name: "Test van", insuredValue: 4_000_000, from: t }, "Test");
  void van;
  const a = (await s.getPolicy(pols[0].id))!, added = a.coverages.at(-1)!;
  await s.changeCover(pols[0].id, added.id, { from: t, reason: "Worth more", insuredValue: 6_000_000 }, "Test");
  const b = (await s.getPolicy(pols[1].id))!;
  if (b.coverages.filter((c) => !c.ended_on).length > 1) await s.changeCover(pols[1].id, b.coverages[0].id, { from: t, reason: "Not needed" }, "Test");
  await s.cancelPolicy(pols[2].id, t, "Closed", "Test");
  let lines = 0;
  for (const { id } of pols) {
    const x = (await s.getPolicy(id))!, p = x.policy as any;
    for (const l of x.ledger) {
      const c = sliceOf(l.calc as any, p.end_date);
      if (!c) continue;
      lines++;
      assert.ok(Math.abs((c.annual * c.days) / c.termDays - Math.abs(l.amount)) <= 1, `${p.number}, ${l.title}: the piece isn't worth the line`);
      assert.equal(c.kind === "add", l.amount > 0);
    }
  }
  assert.ok(lines > 10);
});
test("help: every link leads somewhere, and the search finds the usual questions", async () => {
  const { FAQS, GUIDES, search } = await import("../lib/help.ts");
  for (const g of [...FAQS.flatMap((f) => f.guide ?? []), ...Object.values(GUIDES).flatMap((x) => x.more ?? [])]) assert.ok(GUIDES[g], g);
  assert.equal(search("Why did my premium change?")[0].title, "Why did my premium change?");
  assert.ok(search("second charge").some((x) => x.title.includes("premium change")));
  assert.ok(search("refund").length >= 3);
  assert.ok(search("landlord proof").some((x) => x.href.includes("prove")));
  assert.deepEqual([search(""), search("zebra")], [[], []]);
});
