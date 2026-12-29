import { randomUUID } from "node:crypto";
import { query, tx, type Q, type Row } from "./db.ts";
import { mustBeAllowed, stateOf, type Seller } from "./market.ts";
import { log, notify, stripe } from "./integrations.ts";
import { limitsFor } from "./quote.ts";
import { liveRates } from "./prices.ts";
import { BASE, PRODUCTS, isProduct, addDays, daysBetween, isDate, money, niceDate, plural, usd, priceCancel, priceCharge, priceCorrection, termEnd, type Calc, type ProductKey } from "./pricing.ts";

/** A mistake the user can fix. Its message is safe to show. */
export class UserError extends Error {}
export function must(ok: unknown, msg: string): asserts ok { if (!ok) throw new UserError(msg); }
export const id = (p: string) => `${p}_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
export const now = () => new Date().toISOString();
export const today = () => now().slice(0, 10);

export type Entry = { id: string; policy_id: string; coverage_id: string | null; type: string; amount: number; title: string; reason: string | null; calc: Calc | null; corrects_id: string | null; payment_id: string | null; actor: string; created_at: string };
export type Payment = { id: string; policy_id: string; direction: "payment" | "refund"; amount: number; status: string; provider: string; session_id: string | null; provider_ref: string | null; refund_of: string | null; created_at: string; updated_at: string };

const sum = (rows: { amount: number }[]) => rows.reduce((t, r) => t + r.amount, 0);
const balanceOf = async (q: Q, policyId: string) => sum(await q<Entry>("select amount from ledger where policy_id=$1", [policyId]));
const billedFor = async (q: Q, coverageId: string) => sum(await q<Entry>("select amount from ledger where coverage_id=$1", [coverageId]));

/** A price per day never changes when a start date moves, so days are always divided by the term it was sold with. */
export const rated = (p: Row): string => p.rated_from ?? p.start_date;
/** How far back a start date can be corrected. */
export const BACKDATE_DAYS = 30;
export type Change = { actor?: string; noLosses?: boolean };
const backdated = (from: string, to: string) => to < from && to < today();

/** Every write takes this lock first, so two clicks can never calculate from the same stale balance. */
export async function lockPolicy(q: Q, policyId: string) {
  const [p] = await q("select * from policies where id=$1 for update", [policyId]);
  must(p, "That policy no longer exists.");
  return p;
}
async function post(q: Q, e: { policyId: string; coverageId?: string; type: string; amount: number; title: string; reason?: string; calc?: Calc; correctsId?: string; paymentId?: string; actor: string; at?: string }) {
  const eid = id("led");
  await q(`insert into ledger (id,policy_id,coverage_id,type,amount,title,reason,calc,corrects_id,payment_id,actor,created_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [eid, e.policyId, e.coverageId ?? null, e.type, e.amount, e.title, e.reason ?? null, e.calc ? JSON.stringify(e.calc) : null, e.correctsId ?? null, e.paymentId ?? null, e.actor, e.at ?? now()]);
  return eid;
}
export const event = (q: Q, policyId: string, title: string, detail: string, actor: string, at = now()) =>
  q("insert into events (policy_id,title,detail,actor,created_at) values ($1,$2,$3,$4,$5)", [policyId, title, detail, actor, at]);

export const VALUES = { min: 100_000, max: 500_000_000 };
export function checkValue(cents: number) {
  must(Number.isInteger(cents) && cents >= VALUES.min && cents <= VALUES.max, `Insured value must be between ${usd(VALUES.min)} and ${usd(VALUES.max)}.`);
}

export const checkAmount = (product: string, cents: number) => { const set = limitsFor(product); if (set) must(set.includes(cents), `Select a ${product === "cyber" ? "cyber" : "general liability"} limit.`); else checkValue(cents); };

export async function insertCoverage(q: Q, policy: Row, product: ProductKey, name: string, insuredValue: number, from: string, actor: string, at?: string, rateBps: number = BASE[product], replaces: string | null = null) {
  const calc = priceCharge({ insuredValue, rateBps, from, termStart: rated(policy), termEnd: policy.end_date });
  const cid = id("cov");
  await q("insert into coverages (id,policy_id,product,name,insured_value,rate_bps,annual,effective_date,created_at,replaces) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    [cid, policy.id, product, name, insuredValue, rateBps, calc.annual, from, at ?? now(), replaces]);
  await post(q, { policyId: policy.id, coverageId: cid, type: "charge", amount: calc.amount, title: replaces ? `${name}, new limit` : `${name} premium`, calc, actor, at });
  return { cid, calc };
}

export async function insertPolicy(q: Q, i: { business: string; owner: string; email: string; start: string; insuredValue: number; more?: [ProductKey, string, number][]; /** Who bought or issued it. The customer, unless a broker did. */ by?: string }, at?: string) {
  const customerId = id("cus"), policyId = id("pol"), end = termEnd(i.start), when = at ?? now(), by = i.by ?? i.owner;
  await q("insert into customers values ($1,$2,$3,$4,$5)", [customerId, i.business, i.owner, i.email, when]);
  const policy = { id: policyId, number: "POL-" + randomUUID().slice(0, 6).toUpperCase(), start_date: i.start, end_date: end };
  await q("insert into policies (id,number,customer_id,start_date,end_date,status,created_at) values ($1,$2,$3,$4,$5,'active',$6)", [policyId, policy.number, customerId, i.start, end, when]);
  let total = 0;
  const lines: [ProductKey, string, number][] = [["property", PRODUCTS.property.label, i.insuredValue], ...(i.more ?? [])];
  for (const [product, name, value] of lines) total += (await insertCoverage(q, policy, product, name, value, i.start, by, at)).calc.amount;
  await event(q, policyId, "Policy issued", `${lines.map((l) => l[1]).join(", ")}, ${niceDate(i.start)} to ${niceDate(end)}. Premium ${money(total)}.`, by, at);
  return { policy, total };
}

export async function issuePolicy(i: { business: string; owner: string; email: string; start: string; insuredValue: number }) {
  must(i.business.trim() && i.owner.trim(), "Enter the business name and contact name.");
  must(/^\S+@\S+\.\S+$/.test(i.email), "Enter a valid email address.");
  must(isDate(i.start), "Enter a valid effective date.");
  must(Math.abs(daysBetween(today(), i.start)) <= 365, "The effective date must be within one year of today.");
  checkValue(i.insuredValue);
  const { policy, total } = await tx((q) => insertPolicy(q, i));
  await notify(policy.id, "Policy issued", `Hi ${i.owner}, ${i.business} is insured from ${niceDate(i.start)}. Annual premium: ${money(total)}.`);
  return policy.id;
}

export async function addCoverage(policyId: string, i: { product: ProductKey; name: string; insuredValue: number; from: string; /** The rate they were shown. */ rate?: number }, actor = "Broker", seller?: Seller) {
  must(isProduct(i.product), "Select a coverage.");
  must(i.product !== "auto" || i.name.trim(), "Enter the vehicle.");
  i = { ...i, name: i.product === "auto" ? i.name : PRODUCTS[i.product].label };
  checkAmount(i.product, i.insuredValue);
  const [who] = await query("select c.business, c.address from customers c join policies p on p.customer_id=c.id where p.id=$1", [policyId]);
  await mustBeAllowed(stateOf(who?.address), [i.product], { business: who?.business, actor, seller });
  const calc = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy is canceled, so coverage can't be added.");
    checkInTerm(p, i.from);
    // A policy can list many vehicles, but only one of everything else.
    must(i.product === "auto" || !(await q("select 1 from coverages where policy_id=$1 and product=$2 and ended_on is null", [policyId, i.product])).length, `${i.name} is already on this policy. Change its amount instead.`);
    must(actor !== "Customer" || i.from >= today(), "New coverage can start today or later. An earlier date can be corrected afterwards.");
    // Cover added today is priced from today's list. What's already on the policy keeps its own rate.
    const rate = (await liveRates(q))[i.product];
    must(i.rate === undefined || i.rate === rate, "The rate for this coverage has changed. Review the new premium, then add it.");
    const r = await insertCoverage(q, p, i.product, i.name.trim(), i.insuredValue, i.from, actor, undefined, rate);
    await event(q, policyId, "Coverage added", `${i.name.trim()}, ${usd(i.insuredValue)}, from ${niceDate(i.from)}. ${money(r.calc.amount)} for ${plural(r.calc.days, "day")}.`, actor);
    return r.calc;
  });
  await notify(policyId, `${i.name.trim()} added to your policy`, `Effective ${niceDate(i.from)}. Additional premium: ${money(calc.amount)} for ${plural(calc.days, "day")}.`);
}

function checkInTerm(p: Row, d: string) {
  must(isDate(d), "Enter a valid date.");
  must(d >= p.start_date && d < p.end_date, `The date must be between ${niceDate(p.start_date)} and ${niceDate(addDays(p.end_date, -1))}.`);
}

const NO_LOSSES = "Confirm that nothing was damaged, lost or stolen, because the new date covers days that have already passed.";

export async function correctDate(policyId: string, coverageId: string, newFrom: string, reason: string, { actor = "Broker", noLosses = false }: Change = {}) {
  must(reason.trim(), "Enter the supporting document. It appears on the statement.");
  const calc = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy is canceled, so its dates are locked.");
    checkInTerm(p, newFrom);
    const [c] = await q("select * from coverages where id=$1 and policy_id=$2", [coverageId, policyId]);
    must(c, "That coverage isn't on this policy.");
    must(!c.ended_on && !c.replaces, "This coverage's limit was changed, so its dates are fixed.");
    must(c.effective_date !== p.start_date, "This coverage starts with the policy, so correct the policy effective date.");
    must(c.effective_date !== newFrom, "That is the current effective date.");
    must(noLosses || !backdated(c.effective_date, newFrom), NO_LOSSES);
    const calc = priceCorrection({ annual: c.annual, billed: await billedFor(q, coverageId), oldFrom: c.effective_date, newFrom, termStart: rated(p), termEnd: p.end_date });
    const [original] = await q<Entry>("select id from ledger where coverage_id=$1 and type='charge'", [coverageId]);
    await q("update coverages set effective_date=$1 where id=$2", [newFrom, coverageId]);
    await post(q, { policyId, coverageId, type: "correction", amount: calc.amount, title: `${c.name} effective date correction`, reason: reason.trim(), calc, correctsId: original.id, actor });
    await event(q, policyId, "Effective date corrected", `${c.name}: ${niceDate(calc.oldFrom)} changed to ${niceDate(newFrom)}. ${calc.amount >= 0 ? money(calc.amount) + " more" : money(-calc.amount) + " less"}. Reason: ${reason.trim()}`, actor);
    return calc;
  });
  await notify(policyId, "Effective date corrected", `The effective date is now ${niceDate(newFrom)}, previously ${niceDate(calc.oldFrom)}. ${calc.amount >= 0 ? `Additional premium: ${money(calc.amount)}.` : `Return premium: ${money(-calc.amount)}.`}`);
}

/** Moves the start of the whole policy. The end date and the price per day stay the same. */
export async function correctStart(policyId: string, newStart: string, reason: string, { actor = "Broker", noLosses = false }: Change = {}) {
  must(reason.trim(), "Enter the supporting document. It appears on the statement.");
  must(isDate(newStart), "Enter a valid date.");
  const { total, old } = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy is canceled, so its dates are locked.");
    must(!p.renews, "This policy starts the day the previous term ends, so its effective date is fixed.");
    must(p.start_date !== newStart, "That is the current effective date.");
    const earliest = addDays(rated(p), -BACKDATE_DAYS);
    must(newStart >= earliest && newStart < p.end_date, `The date must be between ${niceDate(earliest)} and ${niceDate(addDays(p.end_date, -1))}.`);
    must(noLosses || !backdated(p.start_date, newStart), NO_LOSSES);
    let total = 0;
    const covers = await q("select * from coverages where policy_id=$1 order by (product<>'property'), created_at, id", [policyId]);
    // Cover that was replaced or removed on the day it began never ran, so it has no dates to move.
    for (const c of covers.filter((c) => c.ended_on !== c.effective_date)) {
      must(!c.ended_on || newStart < c.ended_on, `${c.name} was changed on ${niceDate(c.ended_on ?? p.end_date)}, so the policy has to start before that.`);
      // Items added later keep their own date, unless the policy now starts after them.
      if (c.effective_date !== p.start_date && c.effective_date >= newStart) continue;
      const calc = priceCorrection({ annual: c.annual, billed: await billedFor(q, c.id), oldFrom: c.effective_date, newFrom: newStart, termStart: rated(p), termEnd: p.end_date, to: c.ended_on ?? undefined });
      const [original] = await q<Entry>("select id from ledger where coverage_id=$1 and type='charge'", [c.id]);
      await q("update coverages set effective_date=$1 where id=$2", [newStart, c.id]);
      await post(q, { policyId, coverageId: c.id, type: "correction", amount: calc.amount, title: `${c.name} effective date correction`, reason: reason.trim(), calc, correctsId: original.id, actor });
      total += calc.amount;
    }
    await q("update policies set start_date=$1, rated_from=$2 where id=$3", [newStart, rated(p), policyId]);
    await event(q, policyId, "Effective date corrected", `${niceDate(p.start_date)} changed to ${niceDate(newStart)}. ${total >= 0 ? money(total) + " more" : money(-total) + " less"}. Reason: ${reason.trim()}`, actor);
    return { total, old: p.start_date as string };
  });
  await notify(policyId, "Policy effective date corrected", `The effective date is now ${niceDate(newStart)}, previously ${niceDate(old)}. ${total >= 0 ? `Additional premium: ${money(total)}.` : `Return premium: ${money(-total)}.`}`);
}

export type CoverChange = { from: string; reason: string; /** Leave out to remove the cover. */ insuredValue?: number };
/** Changes the amount of one cover, or removes it, from a day onwards. The old cover is credited for the days it won't
 *  run and a new one is charged for them, so every line on the statement is still an amount, a rate and some days. */
export async function changeCover(policyId: string, coverageId: string, i: CoverChange, actor = "Broker") {
  must(i.reason.trim(), "Enter a reason for the change. It appears on the statement.");
  must(isDate(i.from), "Enter a valid date.");
  const value = i.insuredValue;
  const { name, net } = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy is canceled, so its coverage can't be changed.");
    const live = await q("select * from coverages where policy_id=$1 and ended_on is null", [policyId]), c = live.find((x) => x.id === coverageId);
    must(c, "That coverage is no longer on this policy.");
    if (value !== undefined) checkAmount(c.product, value);
    must(value !== c.insured_value, "That is the current limit or value.");
    must(value !== undefined || live.length > 1, "The last coverage can't be removed, so cancel the policy instead.");
    const first = c.effective_date > today() ? c.effective_date : today();
    must(i.from >= first && i.from < p.end_date, `The change can start between ${niceDate(first)} and ${niceDate(addDays(p.end_date, -1))}.`);
    const calc = priceCancel({ annual: c.annual, billed: await billedFor(q, c.id), from: c.effective_date, cancelOn: i.from, termStart: rated(p), termEnd: p.end_date });
    const [original] = await q<Entry>("select id from ledger where coverage_id=$1 and type='charge'", [c.id]);
    await q("update coverages set ended_on=$1 where id=$2", [i.from, c.id]);
    const removing = value === undefined;
    if (calc.amount !== 0) await post(q, { policyId, coverageId: c.id, type: removing ? "removal" : "change", amount: calc.amount, title: removing ? `${c.name} removed` : `${c.name}, previous limit`, reason: i.reason.trim(), calc, correctsId: original.id, actor });
    const added = removing ? 0 : (await insertCoverage(q, p, c.product, c.name, value, i.from, actor, undefined, c.rate_bps, c.id)).calc.amount;
    const net = calc.amount + added;
    await event(q, policyId, removing ? "Coverage removed" : "Limit changed", `${c.name}${removing ? "" : `: ${usd(c.insured_value)} changed to ${usd(value)}`}, from ${niceDate(i.from)}. ${net >= 0 ? `${money(net)} more` : `${money(-net)} less`}. Reason: ${i.reason.trim()}`, actor);
    return { name: c.name as string, net };
  });
  await notify(policyId, value === undefined ? `${name} was removed from your policy` : `${name} was changed`, `Effective ${niceDate(i.from)}. ${net >= 0 ? `Additional premium: ${money(net)}.` : `Return premium: ${money(-net)}.`}`);
}

async function cancelTerm(q: Q, p: Row, cancelOn: string, reason: string, actor: string) {
  let total = 0;
  for (const c of await q("select * from coverages where policy_id=$1 order by created_at", [p.id])) {
    const calc = priceCancel({ annual: c.annual, billed: await billedFor(q, c.id), from: c.effective_date, cancelOn, termStart: rated(p), termEnd: p.end_date, to: c.ended_on ?? undefined });
    const [original] = await q<Entry>("select id from ledger where coverage_id=$1 and type='charge'", [c.id]);
    if (calc.amount !== 0) await post(q, { policyId: p.id, coverageId: c.id, type: "cancellation", amount: calc.amount, title: `${c.name} unearned premium`, reason: reason.trim(), calc, correctsId: original.id, actor });
    total += calc.amount;
  }
  await q("update policies set status='cancelled', cancelled_on=$1 where id=$2", [cancelOn, p.id]);
  await event(q, p.id, "Policy canceled", `Coverage ends ${niceDate(cancelOn)}. ${money(-total)} unearned premium credited. Reason: ${reason.trim()}`, actor);
  return total;
}
/** Canceling the current term also cancels a renewal that follows it, in full, because nobody wants a gap and then a new year. */
export async function cancelPolicy(policyId: string, cancelOn: string, reason: string, actor = "Broker") {
  must(reason.trim(), "Enter a cancellation reason.");
  // An unpaid renewal can't be left open to pay for after the policy is gone.
  for (const x of await query("select id from policies where renews=$1 and status='pending'", [policyId])) await closeCheckouts(x.id);
  const { credit, also } = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    must(p.status === "active", "This policy is already canceled.");
    checkInTerm(p, cancelOn);
    let credit = await cancelTerm(q, p, cancelOn, reason, actor);
    await q("update policies set status='void' where renews=$1 and status='pending'", [policyId]);
    const [next] = await q("select * from policies where renews=$1 and status='active' for update", [policyId]);
    if (next) credit += await cancelTerm(q, next, next.start_date, reason, actor);
    return { credit, also: next?.number as string | undefined };
  });
  await notify(policyId, "Your policy has been canceled", `Coverage ends ${niceDate(cancelOn)}. ${also ? `Renewal ${also} was canceled too. ` : ""}Unearned premium credited: ${money(-credit)}.`);
}

/** Turns a quote's policy on. Other open quotes cover the same business, so they close. */
export async function activate(q: Q, policy: Row, actor: string, how: string) {
  await q("update policies set status='active' where id=$1", [policy.id]);
  if (policy.renews) await event(q, policy.renews, "Policy renewed", `${policy.number}, from ${niceDate(policy.start_date)} to ${niceDate(policy.end_date)}.`, actor);
  await event(q, policy.id, policy.renews ? "Renewal confirmed" : "Policy started", `In force ${niceDate(policy.start_date)} to ${niceDate(policy.end_date)}.`, actor);
  for (const x of await q("select id, policy_id from quotes where customer_id=$1 and status='open'", [policy.customer_id])) {
    const bought = x.policy_id === policy.id;
    await q("update quotes set status=$1, updated_at=$2 where id=$3", [bought ? "bought" : "closed", now(), x.id]);
    await q("insert into quote_events (quote_id,title,actor,created_at) values ($1,$2,$3,$4)", [x.id, bought ? how : "Closed, another quote was bought", actor, now()]);
  }
}

async function linkOpenEntries(q: Q, paymentId: string, policyId: string) {
  await q(`insert into payment_entries (payment_id, entry_id)
    select $1, l.id from ledger l where l.policy_id=$2 and l.payment_id is null and l.amount<>0
    and not exists (select 1 from payment_entries pe join payments p on p.id=pe.payment_id where pe.entry_id=l.id and p.status='succeeded')`, [paymentId, policyId]);
}

/** Moves a payment to its final state exactly once, however many times it is told to. */
export async function settle(paymentId: string, status: "succeeded" | "failed" | "expired", ref?: string | null) {
  const done = await tx(async (q) => {
    const [found] = await q<Payment>("select policy_id from payments where id=$1", [paymentId]);
    if (!found) return null;
    const policy = await lockPolicy(q, found.policy_id);
    const [p] = await q<Payment>("select * from payments where id=$1", [paymentId]);
    if (p.status === "succeeded" || p.status === status) return null;
    if (p.status === "expired" && status === "failed") return null;
    await q("update payments set status=$1, provider_ref=coalesce($2,provider_ref), updated_at=$3 where id=$4", [status, ref ?? null, now(), paymentId]);
    const out = p.direction === "refund";
    if (status === "succeeded") {
      await post(q, { policyId: p.policy_id, type: p.direction, amount: out ? p.amount : -p.amount, title: out ? "Refund sent" : "Payment received", paymentId, actor: p.provider === "stripe" ? "Stripe" : "Simulated" });
      await event(q, p.policy_id, out ? "Refund sent" : "Payment received", money(p.amount), p.provider === "stripe" ? "Stripe" : "Simulated");
      if (!out && policy.status === "pending") {
        await activate(q, policy, "Corgi", "Paid, now a policy");
      }
    } else if (status === "failed") {
      await event(q, p.policy_id, out ? "Refund failed" : "Payment failed", `${money(p.amount)}. Nothing was ${out ? "sent" : "taken"}.`, p.provider === "stripe" ? "Stripe" : "Simulated");
    }
    return p;
  });
  if (done && status === "succeeded")
    await notify(done.policy_id, done.direction === "refund" ? "Refund issued" : "Payment received", `${money(done.amount)}. Your statement shows what it applies to.`);
  return Boolean(done);
}

/** Asks Stripe what really happened. Used on return from checkout, so a late webhook doesn't matter. */
export async function syncSession(paymentId: string) {
  const [p] = await query<Payment>("select * from payments where id=$1", [paymentId]);
  const s = stripe();
  if (!p || !s || !p.session_id || p.status === "succeeded") return p ?? null;
  const session = await s.checkout.sessions.retrieve(p.session_id);
  if (session.payment_status === "paid") {
    await settle(p.id, "succeeded", String(session.payment_intent));
    await log({ externalId: String(session.payment_intent), provider: "stripe", mode: "sandbox", action: "payment confirmed", status: "succeeded", detail: money(p.amount), policyId: p.policy_id });
  }
  else if (session.status === "expired") await settle(p.id, "expired");
  return (await query<Payment>("select * from payments where id=$1", [paymentId]))[0];
}

/** Catches payments made by someone who closed the tab before returning from Stripe. */
export async function syncPending(policyId: string) {
  if (!stripe()) return;
  const waiting = await query<Payment>("select id from payments where policy_id=$1 and direction='payment' and provider='stripe' and status='pending' and session_id is not null", [policyId]);
  for (const p of waiting) await syncSession(p.id).catch((e) => console.error("stripe sync failed", e));
}

/** Closes earlier unfinished checkouts so the same bill can't be paid twice. */
export async function closeCheckouts(policyId: string) {
  const s = stripe();
  for (const old of await query<Payment>("select * from payments where policy_id=$1 and direction='payment' and status in ('pending','failed')", [policyId])) {
    if (old.provider === "stripe" && s && old.session_id) {
      const fresh = await syncSession(old.id);
      if (fresh?.status === "succeeded" || fresh?.status === "expired") continue;
      await s.checkout.sessions.expire(old.session_id);
    }
    if (old.status === "pending") await settle(old.id, "expired");
  }
}

export async function startPayment(policyId: string, origin: string, cancelPath = `/policies/${policyId}`): Promise<string> {
  await closeCheckouts(policyId);
  const s = stripe();
  const provider = s ? "stripe" : "simulated";
  const pay = await tx(async (q) => {
    const p = await lockPolicy(q, policyId);
    const amount = await balanceOf(q, policyId);
    must(p.status !== "void", "This quote was updated. Review it again before paying.");
    must(amount > 0, "No balance is due.");
    must(amount >= 50, `${money(amount)} is below the $0.50 card minimum, so it carries over to your next balance.`);
    const pid = id("pay");
    await q("insert into payments (id,policy_id,direction,amount,status,provider,created_at,updated_at) values ($1,$2,'payment',$3,'pending',$4,$5,$5)", [pid, policyId, amount, provider, now()]);
    await linkOpenEntries(q, pid, policyId);
    return { pid, amount, number: p.number };
  });
  if (!s) return `/pay/${pay.pid}`;
  try {
    const session = await s.checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: pay.amount, product_data: { name: `Corgi trial demo policy ${pay.number}` } } }],
      metadata: { payment_id: pay.pid },
      payment_intent_data: { metadata: { payment_id: pay.pid } },
      success_url: `${origin}/pay/return?p=${pay.pid}`,
      cancel_url: `${origin}${cancelPath}`,
    }, { idempotencyKey: pay.pid });
    await query("update payments set session_id=$1 where id=$2", [session.id, pay.pid]);
    await log({ externalId: session.id, provider: "stripe", mode: "sandbox", action: "checkout session created", status: "pending", detail: money(pay.amount), policyId });
    return session.url!;
  } catch (e) {
    console.error("stripe checkout failed", e);
    await settle(pay.pid, "failed");
    throw new UserError("Stripe couldn't open the checkout. Nothing was charged. Please try again.");
  }
}

/** Emails the customer what they owe and why, with a link to pay it. */
export const ISSUED = "Certificate issued";
export async function issueCertificate(policyId: string, holder: string, actor: string) {
  must(holder, "Enter the certificate holder.");
  const v = await getPolicy(policyId);
  must(v && v.policy.status === "active", "Certificates can only be issued on an active policy.");
  must(v.payments.some((x) => x.direction === "payment" && x.status === "succeeded"), "Certificates are available once the first payment clears.");
  must(!v.events.some((e) => e.title === ISSUED && e.detail === holder), "That holder already has a certificate. Open it from the list.");
  await tx((q) => event(q, policyId, ISSUED, holder, actor));
}
export async function sendBill(policyId: string, actor: string, link: string) {
  const v = await getPolicy(policyId);
  must(v && v.balance > 0, "No balance is due on this policy.");
  await tx((q) => event(q, policyId, "Payment link sent", `${money(v.balance)}, to ${v.policy.owner}.`, actor));
  await notify(policyId, `${money(v.balance)} is due for ${v.policy.business}`, `Hi ${v.policy.owner}, ${money(v.balance)} is due on policy ${v.policy.number}. View the statement and pay: ${link}`);
}

export async function sendRefund(policyId: string, actor = "Admin") {
  const refunds = await tx(async (q) => {
    await lockPolicy(q, policyId);
    const waiting = sum(await q<Payment>("select amount from payments where policy_id=$1 and direction='refund' and status='pending'", [policyId]));
    let due = -(await balanceOf(q, policyId)) - waiting;
    must(due > 0, waiting ? "A refund is already being processed." : "No refund is due.");
    const made: Payment[] = [];
    // Newest payment first, never more than each payment has left.
    for (const p of await q<Payment>("select * from payments where policy_id=$1 and direction='payment' and status='succeeded' order by created_at desc", [policyId])) {
      const used = sum(await q<Payment>("select amount from payments where refund_of=$1 and status in ('pending','succeeded')", [p.id]));
      const amount = Math.min(due, p.amount - used);
      if (amount <= 0) continue;
      const rid = id("ref");
      await q("insert into payments (id,policy_id,direction,amount,status,provider,refund_of,created_at,updated_at) values ($1,$2,'refund',$3,'pending',$4,$5,$6,$6)", [rid, policyId, amount, p.provider, p.id, now()]);
      made.push({ ...p, id: rid, amount });
      due -= amount;
      if (!due) break;
    }
    must(due === 0, "The refund exceeds the payments received. Review the statement.");
    for (const r of made) await linkOpenEntries(q, r.id, policyId);
    await event(q, policyId, "Refund approved", `${money(made.reduce((n, r) => n + r.amount, 0))}, to the original card.`, actor);
    return made;
  });
  let failed = false;
  for (const r of refunds) {
    if (r.provider !== "stripe") {
      await log({ provider: "stripe", mode: "simulated", action: "refund", status: "succeeded", detail: money(r.amount), policyId });
      await settle(r.id, "succeeded", "sim_" + r.id.slice(4));
      continue;
    }
    try {
      const s = stripe();
      if (!s) throw new Error("Stripe key missing for a Stripe payment");
      const res = await s.refunds.create({ payment_intent: r.provider_ref!, amount: r.amount, metadata: { payment_id: r.id } }, { idempotencyKey: r.id });
      await log({ externalId: res.id, provider: "stripe", mode: "sandbox", action: "refund", status: res.status ?? "unknown", detail: money(r.amount), policyId });
      if (res.status === "succeeded") await settle(r.id, "succeeded", res.id);
      else if (res.status === "failed" || res.status === "canceled") { failed = true; await settle(r.id, "failed", res.id); }
    } catch (e) {
      console.error("stripe refund failed", e);
      failed = true;
      await settle(r.id, "failed");
    }
  }
  must(!failed, "Stripe couldn't complete the refund. The refund is still due and can be retried.");
}

export async function getPolicy(policyId: string) {
  const [policy] = await query("select p.*, c.business, c.owner, c.email, c.address, c.broker_id, c.agent_id from policies p join customers c on c.id=p.customer_id where p.id=$1", [policyId]);
  if (!policy) return null;
  const [coverages, ledger, payments, links, events] = await Promise.all([
    query("select * from coverages where policy_id=$1 order by array_position(array['property','liability','auto','workers','cyber'], product), created_at, id", [policyId]),
    query<Entry>("select * from ledger where policy_id=$1 order by seq", [policyId]),
    query<Payment>("select * from payments where policy_id=$1 order by created_at", [policyId]),
    query("select pe.* from payment_entries pe join payments p on p.id=pe.payment_id where p.policy_id=$1", [policyId]),
    query("select * from events where policy_id=$1 order by seq desc", [policyId]),
  ]);
  const billed = (cid: string) => sum(ledger.filter((l) => l.coverage_id === cid));
  return { policy, coverages: coverages.map((c) => ({ ...c, billed: billed(c.id) }) as Row), ledger, payments, links, events, balance: sum(ledger) };
}

/** Newest first, except that a renewal waits behind the term it follows until its first day. */
export async function listPolicies(customerId?: string) {
  const rows = await query(`select p.*, c.business, c.owner, c.broker_id, c.agent_id from policies p join customers c on c.id=p.customer_id where p.status in ('active','cancelled') ${customerId ? "and c.id=$2" : ""} order by (p.renews is not null and p.start_date>$1), p.created_at desc, p.id`, customerId ? [today(), customerId] : [today()]);
  const entries = await query<Entry>("select policy_id, type, amount from ledger");
  // Annual premium is the full-year price of what is covered now, the same figure the customer sees. What was billed can be less.
  const covers = await query("select policy_id, annual from coverages where ended_on is null");
  return rows.map((p) => {
    const mine = entries.filter((e) => e.policy_id === p.id);
    const cash = mine.filter((e) => e.type === "payment" || e.type === "refund");
    return { ...p, premium: covers.filter((c) => c.policy_id === p.id).reduce((n, c) => n + Number(c.annual), 0), collected: -sum(cash), balance: sum(mine), upcoming: Boolean(p.renews) && p.start_date > today(), renewed: rows.some((x) => x.renews === p.id && x.status === "active") } as Row;
  });
}


export async function seedPaid(q: Q, policyId: string, amount: number, when: string) {
  const pid = id("pay");
  await q("insert into payments (id,policy_id,direction,amount,status,provider,provider_ref,created_at,updated_at) values ($1,$2,'payment',$3,'succeeded','simulated','demo data',$4,$4)", [pid, policyId, amount, when]);
  await q("insert into payment_entries select $1, id from ledger where policy_id=$2 and payment_id is null and id not in (select entry_id from payment_entries)", [pid, policyId]);
  await post(q, { policyId, type: "payment", amount: -amount, title: "Payment received", paymentId: pid, actor: "Sample data", at: when });
  await event(q, policyId, "Payment received", money(amount), "Sample data", when);
}

/** Fictional demo data. Past payments here are marked simulated because no processor ever saw them. */
export async function resetDemo(onlyIfEmpty = false) {
  await tx(async (q) => {
    if (process.env.DATABASE_URL) await q("select pg_advisory_xact_lock(727402)");
    if (onlyIfEmpty && (await q("select 1 from customers limit 1")).length) return;
    for (const t of ["integration_log", "licenses", "claim_drafts", "ai_keys", "checked", "claim_photos", "claims", "quote_events", "quotes", "payment_entries", "ledger", "payments", "events", "coverages", "policies", "customers", "broker_users", "brokers"]) await q(`delete from ${t}`);
    const t0 = today(), at = (n: number, h = 10) => `${addDays(t0, -n)}T${String(h).padStart(2, "0")}:00:00.000Z`;
    const paid = (policyId: string, amount: number, when: string) => seedPaid(q, policyId, amount, when);
    const amara = await insertPolicy(q, { business: "Amara Foods", owner: "Amara Bello", email: "amara@example.com", start: addDays(t0, -60), insuredValue: 12_000_000 }, at(60, 9));
    await paid(amara.policy.id, amara.total, at(60));
    const from = addDays(t0, -21);
    const van = await insertCoverage(q, amara.policy, "auto", "Delivery van", 4_000_000, from, "Amara Bello", at(21, 9));
    await event(q, amara.policy.id, "Coverage added", `Delivery van, ${usd(4_000_000)}, from ${niceDate(from)}. ${money(van.calc.amount)} for ${plural(van.calc.days, "day")}.`, "Amara Bello", at(21, 9));
    await paid(amara.policy.id, van.calc.amount, at(21));
    await insertPolicy(q, { business: "Tan Design Office", owner: "Mei Tan", email: "mei@example.com", start: addDays(t0, -3), insuredValue: 6_500_000, more: [["cyber", PRODUCTS.cyber.label, 25_000_000]] }, at(3));
    const paint = await insertPolicy(q, { business: "Second Coat Painting", owner: "Rosa Delgado", email: "rosa@example.com", start: addDays(t0, -120), insuredValue: 9_000_000, more: [["liability", PRODUCTS.liability.label, 100_000_000], ["workers", PRODUCTS.workers.label, 18_000_000]] }, at(120, 9));
    await paid(paint.policy.id, paint.total, at(120));
  });
}
