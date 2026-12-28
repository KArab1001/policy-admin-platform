import { query, tx, type Q } from "./db.ts";
import { note } from "./audit.ts";
import { BASE, PRODUCTS, addDays, daysBetween, isDate, niceDate, pct, type ProductKey, type Rates } from "./pricing.ts";
import { id, must, now, today } from "./services.ts";

/** A numbered price list. A draft can change. Once approved, its prices never do: a new price is always a new list. */
export type PriceList = { id: string; version: number; rates: Rates; status: "draft" | "approved" | "dropped"; reason: string; made_by: string; updated_at: string; approved_by: string | null; live_from: string | null };
export const RATE_KEYS = [...Object.keys(PRODUCTS), "noSprinklers"] as (keyof Rates)[];
export const rateName = (k: keyof Rates) => (k === "noSprinklers" ? "Extra for no sprinklers" : PRODUCTS[k as ProductKey].label);
export const changes = (a: Rates, b: Rates) => RATE_KEYS.filter((k) => a[k] !== b[k]);
const said = (a: Rates, b: Rates) => changes(a, b).map((k) => `${rateName(k)} ${pct(a[k])} to ${pct(b[k])}`).join(", ");

/** The list new quotes and new cover use today. A list with a later date takes over on that day by itself. */
export async function liveList(q: Q = query): Promise<PriceList> {
  return (await q<PriceList>("select * from price_lists where status='approved' and live_from<=$1 order by live_from desc, version desc limit 1", [today()]))[0];
}
export const liveRates = async (q: Q = query) => (await liveList(q)).rates;
/** The one change in progress: a draft, or an approved list whose day hasn't come. */
export async function nextList(q: Q = query): Promise<PriceList | null> {
  return (await q<PriceList>("select * from price_lists where status='draft' or (status='approved' and live_from>$1) limit 1", [today()]))[0] ?? null;
}
export const pastLists = () => query<PriceList>("select * from price_lists where status='approved' and live_from<=$1 order by live_from desc, version desc", [today()]);

/** Percentages as typed, like "1.25". Kept as whole hundredths of a percent, so no price is ever rounded twice. */
export function readRates(get: (k: string) => string): Rates {
  return Object.fromEntries(RATE_KEYS.map((k) => {
    const t = get(k).trim().replace(/%$/, "");
    must(/^\d{1,2}(\.\d{1,2})?$/.test(t), `${rateName(k)} needs a number with up to 2 decimals, like 1.25.`);
    const n = Math.round(Number(t) * 100);
    must(k === "noSprinklers" ? n <= 500 : n >= 1 && n <= 2000, k === "noSprinklers" ? "The extra for no sprinklers can be 0% to 5%." : `${rateName(k)} can be 0.01% to 20%.`);
    return [k, n];
  })) as Rates;
}
/** One change at a time, so nobody approves a price that was worked out against an older list. */
const lock = (q: Q) => q("select id from price_lists where version=1 for update");

export async function saveDraft(rates: Rates, reason: string, actor: string) {
  reason = reason.trim().slice(0, 300);
  must(reason, "Say why the price is changing. It's kept with the price list.");
  await tx(async (q) => {
    await lock(q);
    const live = await liveList(q), open = await nextList(q);
    must(open?.status !== "approved", "Another change is already approved and waiting for its day. Withdraw it first.");
    must(changes(live.rates, rates).length, "These are the prices you already have. Change at least one.");
    if (open) await q("update price_lists set rates=$1, reason=$2, made_by=$3, updated_at=$4 where id=$5", [JSON.stringify(rates), reason, actor, now(), open.id]);
    else await q("insert into price_lists (id,version,rates,status,reason,made_by,updated_at) select $1, max(version)+1, $2, 'draft', $3, $4, $5 from price_lists", [id("prl"), JSON.stringify(rates), reason, actor, now()]);
    await note(null, open ? "Price draft changed" : "Price draft written", `${said(live.rates, rates)}. Reason: ${reason}`, actor, q);
  });
}
/** `seen` is the draft's last-changed time from the page they looked at, so nobody approves prices they haven't seen. */
export async function approveList(listId: string, seen: string, from: string, checked: boolean, actor: string) {
  must(checked, "Tick the box to say you've checked the test.");
  must(isDate(from) && from >= today() && daysBetween(today(), from) <= 90, "Pick a day from today to 90 days ahead.");
  return tx(async (q) => {
    await lock(q);
    const open = await nextList(q), live = await liveList(q);
    must(open?.id === listId && open.status === "draft", "That draft isn't waiting any more.");
    must(open.updated_at === seen, "Someone changed this draft while you were looking. Check it again.");
    await q("update price_lists set status='approved', approved_by=$1, live_from=$2, updated_at=$3 where id=$4", [actor, from, now(), listId]);
    await note(null, "Price list approved", `List ${open.version}, live from ${niceDate(from)}: ${said(live.rates, open.rates)}. Written by ${open.made_by === actor ? "the same person" : open.made_by}.`, actor, q);
    return open.version;
  });
}
/** Throws away a draft, or stops an approved list before its day. */
export async function dropList(listId: string, actor: string) {
  await tx(async (q) => {
    await lock(q);
    const open = await nextList(q);
    must(open?.id === listId, "That change is already live or gone.");
    await q("update price_lists set status='dropped', updated_at=$1 where id=$2", [now(), listId]);
    await note(null, open.status === "draft" ? "Price draft deleted" : "Price change withdrawn", `List ${open.version}. Nothing was sold at these prices.`, actor, q);
  });
}
/** What every running policy pays now, and the amounts behind it, for the "what if they all renewed" line. */
export const book = () => query<{ product: ProductKey; value: number; annual: number }>(
  `select c.product, sum(c.insured_value)::float8 as value, sum(c.annual)::float8 as annual from coverages c join policies p on p.id=c.policy_id
   where p.status='active' and p.end_date>$1 and c.ended_on is null group by c.product`, [today()]);
export const resetPrices = async () => { await query("delete from price_lists where version>1"); await query("update price_lists set status='approved' where version=1"); };
export const latestDay = () => addDays(today(), 90);
export { BASE };
