import test from "node:test";
import assert from "node:assert/strict";
import { match, readDay, type Item } from "../lib/find.ts";
const T = "2026-12-29";
test("reads a day however it is typed, on or after today", () => {
  assert.equal(readDay("refund on Mar 3", T), "2027-03-03");
  assert.equal(readDay("3 march", T), "2027-03-03");
  assert.equal(readDay("cancel 3/14", T), "2027-03-14");
  assert.equal(readDay("in 30 days", T), "2027-01-28");
  assert.equal(readDay("dec 29", T), T);
  assert.equal(readDay("Sept 3rd", T), "2027-09-03");
  assert.equal(readDay("December 31", T), "2026-12-31");
});
test("does not invent a day", () => {
  for (const x of ["refund", "feb 30", "13/40", "marble 3", "", "policy 12"]) assert.equal(readDay(x, T), null, x);
});
test("finds a page by its name or by another word for it", () => {
  const items: Item[] = [{ name: "Billing", to: "/a", kind: "Page", more: "statement pay" }, { name: "Certificate of insurance", to: "/b", kind: "Document", more: "landlord proof" }, { name: "Pay plan", to: "/c", kind: "Page" }];
  assert.deepEqual(match(items, "landlord").map((x) => x.to), ["/b"]);
  assert.deepEqual(match(items, "pay").map((x) => x.to), ["/c", "/a"]);
  assert.deepEqual(match(items, "how do I pay my statement").map((x) => x.to), ["/a"]);
  assert.equal(match(items, "zzz").length, 0);
  assert.equal(match(items, "").length, 3);
});
