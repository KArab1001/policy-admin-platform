import { check } from "../lib/events.ts";
import { levels } from "../lib/quote.ts";
import { certCode, readCode, sign } from "../lib/share.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { annualPremium, daysBetween, isDate, priceCancel, priceCharge, priceCorrection, proRata, termEnd } from "../lib/pricing.ts";

const termStart = "2026-10-28", end = termEnd(termStart);
test("a normal term is 365 days, a leap term is 366", () => {
  assert.equal(daysBetween(termStart, end), 365);
  assert.equal(daysBetween("2027-03-01", termEnd("2027-03-01")), 366);
});
test("a $40,000 van costs $1,460 a year, or $4 a day", () => {
  assert.equal(annualPremium(4_000_000, 365), 146_000);
  assert.equal(proRata(146_000, 1, 365), 400);
});
test("starting a week earlier adds exactly seven days", () => {
  const c = priceCharge({ insuredValue: 4_000_000, rateBps: 365, from: "2026-12-06", termStart, termEnd: end });
  const x = priceCorrection({ annual: c.annual, billed: c.amount, oldFrom: "2026-12-06", newFrom: "2026-11-29", termStart, termEnd: end });
  assert.equal(x.newDays - x.oldDays, 7);
  assert.equal(x.amount, 2_800);
});
test("starting later gives money back", () => {
  const x = priceCorrection({ annual: 146_000, billed: 130_400, oldFrom: "2026-12-06", newFrom: "2026-12-16", termStart, termEnd: end });
  assert.equal(x.amount, -4_000);
});
test("cancelling keeps only the days used", () => {
  assert.equal(priceCancel({ annual: 146_000, billed: 146_000, from: termStart, cancelOn: "2026-11-07", termStart, termEnd: end }).amount, -142_000);
  assert.equal(priceCancel({ annual: 146_000, billed: 146_000, from: termStart, cancelOn: termStart, termStart, termEnd: end }).amount, -146_000);
});
test("impossible dates are rejected", () => {
  assert.equal(isDate("2026-02-30"), false);
  assert.equal(isDate("2026-02-28"), true);
});
test("am I covered is answered from the policy", () => {
  const held = [{ product: "auto", name: "Van", value: 4_000_000 }, { product: "auto", name: "Truck", value: 6_000_000 }];
  assert.match(check("crash", held).text, /\$40,000 for Van, \$60,000 for Truck\. You pay the first \$1,000/);
  assert.deepEqual([check("hack", held).yes, check("hack", held).add], [false, "cyber"]);
  assert.deepEqual([check("flood", held).yes, check("flood", held).add], [false, null]);
});
test("limits are compared at the price they would really cost", () => {
  const a = { covers: ["liability", "cyber"] as any, liability: 100_000_000, cyber: 25_000_000 };
  assert.deepEqual(levels(a).map((l) => [l.total, l.on]), [[125_000, true], [250_000, false], [400_000, false]]);
  assert.equal(levels({ covers: ["property"], property: 1 }).length, 0);
});
test("a certificate link can't be edited, or used as a sign-in", () => {
  const code = certCode("pol_1", "Harbor Properties"), [v, sig] = code.split(".");
  assert.deepEqual(readCode(code), { policyId: "pol_1", holder: "Harbor Properties" });
  assert.equal(readCode(Buffer.from('["pol_2",""]').toString("base64url") + "." + sig), null);
  assert.notEqual(sign(v), sig);
});
