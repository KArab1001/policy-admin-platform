import { randomUUID } from "node:crypto";
import { query, tx, type Q, type Row } from "./db.ts";
import { notify } from "./integrations.ts";
import { mustBeAllowed, stateOf, type Seller } from "./market.ts";
import { liveRates } from "./prices.ts";
import { addDays, annualPremium, daysBetween, money, niceDate, termEnd, type ProductKey, type Rates } from "./pricing.ts";
import { allowed, propertyRate, type Answers } from "./quote.ts";
import { activate, checkAmount, closeCheckouts, event, getPolicy, id, insertCoverage, lockPolicy, must, now, today } from "./services.ts";

/** How long before the end of a term it can be renewed. */
export const RENEW_DAYS = 60;
export type RenewLine = { id: string; product: ProductKey; name: string; insuredValue: number; rateBps: number; before: number };
export const opensOn = (p: Row) => addDays(p.end_date, -RENEW_DAYS);
export const canRenew = (p: Row, t = today()) => p.status === "active" && t >= opensOn(p) && t < p.end_date;

/** The next term, if it has been paid for or issued. */
export async function renewalOf(policyId: string, q: Q = query): Promise<Row | null> {
  return (await q("select * from policies where renews=$1 and status='active'", [policyId]))[0] ?? null;
}
/** The coverage in force, at today's rates. The sprinkler answer comes from the quote the customer bought. */
async function linesFor(q: Q, p: Row): Promise<RenewLine[]> {
  const rates: Rates = await liveRates(q);
  const [told] = await q<{ answers: Answers }>("select answers from quotes where customer_id=$1 and status='bought' order by updated_at desc limit 1", [p.customer_id]);
  const covers = await q("select * from coverages where policy_id=$1 and ended_on is null order by array_position(array['property','liability','auto','workers','cyber'], product), created_at, id", [p.id]);
  return covers.map((c) => ({ id: c.id, product: c.product, name: c.name, insuredValue: c.insured_value, before: c.annual, rateBps: c.product === "property" ? propertyRate(told?.answers ?? {}, rates) : rates[c.product as ProductKey] }));
}
export const renewLines = (p: Row) => linesFor(query, p);

export type Renewal = { /** New amounts by coverage id. Anything left out stays the same. */ amounts: Record<string, number>; /** The premium they were shown. */ shown: number; terms: string; actor: string; /** In force now and billed, instead of once it is paid. */ issue?: boolean; seller?: Seller };
/** The next term is a policy of its own, so the old statement closes as it stands. It starts the day the old one ends. */
export async function renew(policyId: string, i: Renewal): Promise<string> {
  const v = await getPolicy(policyId);
  must(v, "That policy no longer exists.");
  must(v.balance <= 0, `Pay the ${money(v.balance)} balance on ${v.policy.number} before renewing.`);
  await mustBeAllowed(stateOf(v.policy.address), allowed(v.coverages.filter((c) => !c.ended_on).map((c) => c.product)), { business: v.policy.business, actor: i.actor, seller: i.seller });
  for (const x of await query("select id from policies where renews=$1 and status='pending'", [policyId])) await closeCheckouts(x.id);
  const next = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy was canceled, so it can't be renewed.");
    must(today() < p.end_date, "This policy has expired. Get a new quote.");
    must(canRenew(p), `Renewal opens ${niceDate(opensOn(p))}.`);
    must(!(await renewalOf(policyId, q)), "This policy has already been renewed.");
    await q("update policies set status='void' where renews=$1 and status='pending'", [policyId]);
    const lines = (await linesFor(q, p)).map((l) => ({ ...l, insuredValue: i.amounts[l.id] ?? l.insuredValue }));
    for (const l of lines) checkAmount(l.product, l.insuredValue);
    const total = lines.reduce((n, l) => n + annualPremium(l.insuredValue, l.rateBps), 0);
    must(total === i.shown, `The renewal premium is now ${money(total)}. Review it, then renew.`);
    const r = { id: id("pol"), number: "POL-" + randomUUID().slice(0, 6).toUpperCase(), customer_id: p.customer_id, start_date: p.end_date as string, end_date: termEnd(p.end_date), renews: policyId };
    await q("insert into policies (id,number,customer_id,start_date,end_date,status,created_at,rated_from,renews) values ($1,$2,$3,$4,$5,'pending',$6,$4,$7)", [r.id, r.number, r.customer_id, r.start_date, r.end_date, now(), policyId]);
    for (const l of lines) await insertCoverage(q, r, l.product, l.name, l.insuredValue, r.start_date, i.actor, undefined, l.rateBps);
    await event(q, r.id, "Renewal accepted", `Renews ${p.number}, ${money(total)} annual premium. Agreed to the terms (${i.terms}).`, i.actor);
    if (i.issue) await activate(q, r, i.actor, "");
    return { ...r, total };
  });
  if (i.issue) await notify(next.id, `${v.policy.business} policy renewed`, `Hi ${v.policy.owner}, ${i.actor} renewed your policy from ${niceDate(next.start_date)}. ${money(next.total)} is due. Log in to view the renewal and pay.`);
  return next.id;
}
/** Tells the customer the renewal is ready. They review and pay for it themselves. */
export async function offerRenewal(policyId: string, actor: string, link: string) {
  const v = await getPolicy(policyId);
  must(v && canRenew(v.policy) && !(await renewalOf(policyId)), "This policy isn't open for renewal.");
  const total = (await renewLines(v.policy)).reduce((n, l) => n + annualPremium(l.insuredValue, l.rateBps), 0);
  await tx((q) => event(q, policyId, "Renewal offer sent", `${money(total)}, to ${v.policy.owner}.`, actor));
  await notify(policyId, `Renew your policy for ${v.policy.business}`, `Hi ${v.policy.owner}, policy ${v.policy.number} expires ${niceDate(v.policy.end_date)}, in ${daysBetween(today(), v.policy.end_date)} days. The renewal premium is ${money(total)}. Review and renew: ${link}`);
}
