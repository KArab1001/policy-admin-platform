import { randomUUID } from "node:crypto";
import { note } from "./audit.ts";
import { LICENSES_SQL, RULES_SQL, query, tx, type Q, type Row } from "./db.ts";
import { savePhotos, type Photo } from "./photos.ts";
import { mustBeAllowed, type Seller } from "./market.ts";
import { liveRates, resetPrices } from "./prices.ts";
import { notify } from "./integrations.ts";
import { PRODUCTS, addDays, daysBetween, isDate, money, niceDate, plural, termEnd, type ProductKey, type Rates } from "./pricing.ts";
import { DEFAULTS, LIMITS, STATES, TRADES, allowed, quoteLines, quoteTotal, suggested, type Answers, type CoverKey } from "./quote.ts";
import { activate, checkValue, closeCheckouts, event, id, insertCoverage, insertPolicy, listPolicies, must, now, resetDemo, seedPaid, today } from "./services.ts";

export type Quote = { id: string; number: string; customer_id: string; label: string; step: number; status: "open" | "bought" | "closed"; review: "none" | "needed" | "approved" | "declined"; answers: Answers; rates: Rates | null; started_by: string; policy_id: string | null; expires_on: string | null; created_at: string; updated_at: string; business: string; owner: string; email: string; trade: string; broker_id: string | null; agent_id: string | null };
export type BrokerUser = { id: string; broker_id: string; name: string; email: string; role: "owner" | "agent" | "assistant"; broker: string; commission_bps: number };

const clean = (s: string) => s.trim().slice(0, 120);
const mark = (q: Q, quoteId: string, title: string, actor: string, at = now()) => q("insert into quote_events (quote_id,title,actor,created_at) values ($1,$2,$3,$4)", [quoteId, title, actor, at]);
const number = () => "Q-" + randomUUID().slice(0, 5).toUpperCase();

export async function getBrokerUser(userId: string): Promise<BrokerUser | null> {
  const [u] = await query<BrokerUser>("select u.*, b.name as broker, b.commission_bps from broker_users u join brokers b on b.id=u.broker_id where u.id=$1", [userId]);
  return u ?? null;
}

/** One email is one kind of account: a customer or a broker, never both. */
export async function whoHas(email: string): Promise<{ kind: "customer" | "broker"; id: string } | null> {
  const e = email.trim().toLowerCase();
  const [b] = await query("select id from broker_users where lower(email)=$1", [e]);
  if (b) return { kind: "broker", id: b.id };
  const [c] = await query("select id from customers where lower(email)=$1 order by created_at limit 1", [e]);
  return c ? { kind: "customer", id: c.id } : null;
}

export async function startQuote(i: { trade: string; business: string; owner: string; email: string }, by?: BrokerUser) {
  must(TRADES.includes(i.trade), "Select a business type.");
  must(clean(i.business) && clean(i.owner), "Enter the business name and contact name.");
  const email = clean(i.email).toLowerCase();
  must(/^\S+@\S+\.\S+$/.test(email), "Enter a valid email address.");
  const taken = await whoHas(email);
  must(taken?.kind !== "broker", "That email belongs to a broker account. An email can be a customer or a broker, not both.");
  must(!taken, by ? "That email already has an account." : "An account with that email already exists. Log in to continue.");
  return tx(async (q) => {
    const customerId = id("cus");
    await q("insert into customers (id,business,owner,email,created_at,trade,broker_id,agent_id) values ($1,$2,$3,$4,$5,$6,$7,$8)", [customerId, clean(i.business), clean(i.owner), email, now(), i.trade, by?.broker_id ?? null, by?.id ?? null]);
    return { customerId, quoteId: await insertQuote(q, customerId, by ? by.name : "Customer", {}, 0) };
  });
}
/** Another quote for a client the broker already has. Someone with a policy changes that instead. */
export async function quoteClient(customerId: string, by: BrokerUser) {
  const [c] = await query("select * from customers where id=$1 and broker_id=$2", [customerId, by.broker_id]);
  must(c && (by.role !== "agent" || c.agent_id === by.id), "That client isn't assigned to your agency.");
  const [has] = await query("select 1 from policies where customer_id=$1 and status='active' and end_date>$2 limit 1", [customerId, today()]);
  must(!has, "This client already has a policy. Open it to make a change.");
  return tx(async (q) => ({ customerId, quoteId: await insertQuote(q, customerId, by.name, {}, 0) }));
}
/** A new quote for a customer whose policy was canceled. It starts from their last answers, with a new date and claims question. */
export async function requote(customerId: string, by: string) {
  const all = await quotesFor(customerId), last = all[all.length - 1];
  must(last, "That client no longer exists.");
  const [has] = await query("select 1 from policies where customer_id=$1 and status='active' and end_date>$2 limit 1", [customerId, today()]);
  must(!has, "This client already has a policy. Open it to make a change.");
  const open = all.find((x) => x.status === "open");
  if (open) return open.id;
  const { start: _start, claims: _claims, ...answers } = last.answers;
  return tx((q) => insertQuote(q, customerId, by, answers, 0));
}
async function insertQuote(q: Q, customerId: string, by: string, answers: Answers, step: number, label = "Quote", at = now(), status = "open", policyId: string | null = null) {
  const quoteId = id("quo");
  await q("insert into quotes (id,number,customer_id,label,step,status,answers,started_by,policy_id,expires_on,created_at,updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)",
    [quoteId, number(), customerId, label, step, status, JSON.stringify(answers), by, policyId, step >= 3 ? addDays(at.slice(0, 10), 30) : null, at]);
  await mark(q, quoteId, "Quote started", by, at);
  return quoteId;
}

const SELECT = "select q.*, c.business, c.owner, c.email, c.trade, c.broker_id, c.agent_id from quotes q join customers c on c.id=q.customer_id";
export async function getQuote(quoteId: string): Promise<Quote | null> {
  return (await query<Quote>(`${SELECT} where q.id=$1`, [quoteId]))[0] ?? null;
}
export const quotesFor = (customerId: string) => query<Quote>(`${SELECT} where q.customer_id=$1 order by q.created_at`, [customerId]);

/** Saves one page of answers. Each page checks only what it asked. */
export async function saveStep(quoteId: string, step: number, a: Answers, actor: string) {
  const was = await getQuote(quoteId);
  if (was?.status === "open" && step === 1 && a.state && a.state in STATES) await mustBeAllowed(a.state, [], { business: was.business, actor });
  if (was?.status === "open" && step === 2) await mustBeAllowed(was.answers.state, allowed(a.covers ?? []), { business: was.business, actor });
  await tx(async (q) => {
    const [x] = await q<Quote>("select * from quotes where id=$1 for update", [quoteId]);
    must(x, "That quote no longer exists.");
    must(x.status === "open", "This quote has already been used.");
    must(step <= x.step + 1, "Finish the earlier steps first.");
    const next: Answers = { ...x.answers };
    let review = x.review;
    if (step === 1) {
      must(clean(a.street ?? "") && clean(a.city ?? ""), "Enter the street address and city.");
      must(a.state && a.state in STATES, "Coverage isn't available in that state yet.");
      must(/^\d{5}$/.test(a.zip ?? ""), "Enter a 5-digit ZIP code.");
      must(["rent", "own", "none"].includes(a.tenure ?? ""), "Select whether the premises are leased or owned.");
      Object.assign(next, { street: clean(a.street!), city: clean(a.city!), state: a.state, zip: a.zip, tenure: a.tenure });
      await q("update customers set address=$1 where id=$2", [`${next.street}, ${next.city}, ${next.state} ${next.zip}`, x.customer_id]);
    } else if (step === 2) {
      const covers = allowed(a.covers ?? []);
      must(covers.length > 0, "Select at least one coverage.");
      next.covers = covers;
    } else if (step === 3) {
      const has = (c: CoverKey) => next.covers?.includes(c);
      if (has("property")) { checkValue(a.property!); next.property = a.property; must(["yes", "no"].includes(a.sprinklers ?? ""), "Select whether there is a sprinkler system."); next.sprinklers = a.sprinklers; }
      if (has("auto")) { checkValue(a.vehicle!); must(clean(a.vehicleName ?? ""), "Enter the vehicle."); next.vehicle = a.vehicle; next.vehicleName = clean(a.vehicleName!); }
      if (has("workers")) { checkValue(a.payroll!); next.payroll = a.payroll; }
      if (has("liability")) { must((LIMITS.liability as readonly number[]).includes(a.liability!), "Select a general liability limit."); next.liability = a.liability; }
      if (has("cyber")) { must((LIMITS.cyber as readonly number[]).includes(a.cyber!), "Select a cyber limit."); next.cyber = a.cyber; }
      must(isDate(a.start), "Select an effective date.");
      must(a.start >= today() && daysBetween(today(), a.start) <= 60, "The effective date can be up to 60 days from today.");
      must(["yes", "no"].includes(a.claims ?? ""), "Select whether there were prior claims.");
      Object.assign(next, { start: a.start, claims: a.claims });
      review = a.claims === "yes" ? (x.review === "approved" && JSON.stringify(next) === JSON.stringify(x.answers) ? "approved" : "needed") : "none";
    } else must(false, "That step doesn't exist.");
    await q("update quotes set answers=$1, step=greatest(step,$2::int), review=$3, expires_on=$4, updated_at=$5, rates=$7 where id=$6", [JSON.stringify(next), step, review, step === 3 ? addDays(today(), 30) : x.expires_on, now(), quoteId, step === 3 ? JSON.stringify(await liveRates(q)) : x.rates && JSON.stringify(x.rates)]);
    await mark(q, quoteId, ["", "Business details added", "Coverage selected", review === "needed" ? "Quoted, referred to underwriting" : "Quoted"][step], actor);
  });
}

export async function copyQuote(quoteId: string, label: string, actor: string) {
  must(clean(label), "Enter a name for the new quote.");
  const x = await getQuote(quoteId);
  must(x, "That quote no longer exists.");
  return tx((q) => insertQuote(q, x.customer_id, actor, x.answers, Math.min(x.step, 2), clean(label)));
}

/** Prepares the policy for payment. It only becomes active, and the quote only closes, once the money arrives.
 *  When a broker issues it instead, it's active at once and the customer owes the premium. */
export async function buyQuote(quoteId: string, actor: string, issue = false, seller?: Seller): Promise<string> {
  const x = await getQuote(quoteId);
  must(x && x.status === "open", "This quote has already been used.");
  must(x.step >= 3, "Finish the quote first.");
  must(x.review === "none" || x.review === "approved", x.review === "declined" ? "This quote was declined by underwriting." : "This quote is still in underwriting.");
  must(x.expires_on && x.expires_on >= today(), "This quote has expired. Edit and save it for a new premium.");
  must(x.answers.start! >= today(), "The effective date has passed. Select a new one.");
  await mustBeAllowed(x.answers.state, x.answers.covers ?? [], { business: x.business, actor, seller });
  // Issuing closes the customer's other quotes too, so none of them can still be paid.
  for (const o of issue ? await quotesFor(x.customer_id) : [x]) if (o.status === "open" && o.policy_id) await closeCheckouts(o.policy_id);
  const policyId = await tx(async (q) => {
    const [fresh] = await q<Quote>("select * from quotes where id=$1 for update", [quoteId]);
    must(fresh.status === "open", "This quote has already been paid for.");
    if (fresh.policy_id) await q("update policies set status='void' where id=$1 and status='pending'", [fresh.policy_id]);
    const a = fresh.answers, end = termEnd(a.start!), policyId = id("pol");
    const policy = { id: policyId, start_date: a.start!, end_date: end };
    await q("insert into policies (id,number,customer_id,start_date,end_date,status,created_at,rated_from) values ($1,$2,$3,$4,$5,'pending',$6,$4)", [policyId, "POL-" + randomUUID().slice(0, 6).toUpperCase(), fresh.customer_id, a.start, end, now()]);
    for (const l of quoteLines(fresh)) await insertCoverage(q, policy, l.product, l.name, l.insuredValue, a.start!, actor, undefined, l.rateBps);
    await event(q, policyId, "Quote accepted", `${fresh.number}, ${money(quoteTotal(fresh))} annual premium.`, actor);
    await q("update quotes set policy_id=$1, updated_at=$2 where id=$3", [policyId, now(), quoteId]);
    if (issue) await activate(q, { ...policy, customer_id: fresh.customer_id }, actor, "Issued as a policy");
    else await mark(q, quoteId, "Checkout opened", actor);
    return policyId;
  });
  if (issue) await notify(policyId, `${x.business} policy issued`, `Hi ${x.owner}, ${actor} issued your policy. Coverage is effective ${niceDate(x.answers.start!)}. ${money(quoteTotal(x))} is due. Log in to view the policy and pay.`);
  return policyId;
}

export async function reviewQuote(quoteId: string, decision: "approved" | "declined", actor = "Admin") {
  const [x] = await query("update quotes set review=$1, updated_at=$2 where id=$3 and review='needed' and status='open' returning id", [decision, now(), quoteId]);
  must(x, "That quote has already been reviewed.");
  await tx((q) => mark(q, quoteId, decision === "approved" ? "Approved by underwriting" : "Declined by underwriting", actor));
}

/** A broker sets the client up and the client answers the questions. The client stays with the broker who invited them. */
export async function inviteClient(i: { trade: string; business: string; owner: string; email: string }, by: BrokerUser, link: (quoteId: string) => string = () => "") {
  const r = await startQuote(i, by), x = (await getQuote(r.quoteId))!;
  await tx((q) => mark(q, r.quoteId, `Invited ${x.owner}`, by.name));
  await notify(r.quoteId, `${by.broker} invited you to get a quote`, `Hi ${x.owner}, ${by.name} at ${by.broker} has started a quote for ${x.business}. Complete it here: ${link(r.quoteId)}`);
  return r;
}
export async function sendQuote(quoteId: string, actor: string, seller?: Seller, link = "") {
  const x = await getQuote(quoteId);
  must(x && x.status === "open" && x.step >= 3, "Finish the quote before sending it.");
  must(x.review === "none" || x.review === "approved", "This quote is in underwriting.");
  await mustBeAllowed(x.answers.state, x.answers.covers ?? [], { business: x.business, actor, seller });
  await tx((q) => mark(q, quoteId, `Sent to ${x.owner}`, actor));
  await notify(quoteId, `Your quote for ${x.business}`, `Hi ${x.owner}, your quote ${x.number} has an annual premium of ${money(quoteTotal(x))}. It is valid until ${niceDate(x.expires_on!)}.${link && ` Review and buy it here: ${link}`}`);
}
export async function nudge(quoteId: string, actor: string, link = "") {
  const x = await getQuote(quoteId);
  must(x && x.status === "open", "This quote is no longer open.");
  await tx((q) => mark(q, quoteId, "Reminder emailed", actor));
  await notify(quoteId, `Complete your quote for ${x.business}`, `Hi ${x.owner}, your quote is saved. ${link ? `Complete it here: ${link}` : "Log in to complete it."}`);
}

export type Loss = { policyId: string; coverageId: string; on: string; what: string; estimate: number };
/** The same rules whether a person or their AI wrote it. */
export async function checkLoss(i: Loss) {
  must(clean(i.what), "Enter a description of the loss.");
  must(isDate(i.on) && i.on <= today(), "Enter the date of loss.");
  must(Number.isInteger(i.estimate) && i.estimate > 0, "Enter an estimated loss.");
  const [c] = await query("select c.*, p.end_date, p.cancelled_on from coverages c join policies p on p.id=c.policy_id where c.id=$1 and p.id=$2 and p.status in ('active','cancelled')", [i.coverageId, i.policyId]);
  must(c, "Select the coverage for this claim.");
  const stop = [c.ended_on, c.cancelled_on, c.end_date].filter(Boolean).sort()[0];
  must(i.on >= c.effective_date && i.on < stop, `${c.name} was in force from ${niceDate(c.effective_date)} to ${niceDate(stop)}. The date of loss is outside that period.`);
  return c;
}
export async function reportLoss(i: Loss, photos: Photo[] = []) {
  const c = await checkLoss(i);
  const n = "C-" + randomUUID().slice(0, 5).toUpperCase(), claimId = id("clm");
  await tx(async (q) => {
    await q("insert into claims (id,number,policy_id,coverage_id,happened_on,what,estimate,status,created_at) values ($1,$2,$3,$4,$5,$6,$7,'New',$8)", [claimId, n, i.policyId, i.coverageId, i.on, i.what.trim().slice(0, 600), i.estimate, now()]);
    await savePhotos(q, claimId, photos);
    await event(q, i.policyId, "Loss reported", `${n}: ${c.name}, ${niceDate(i.on)}.${photos.length ? ` ${plural(photos.length, "photo")}.` : ""}`, "Customer");
  });
  return n;
}
const NEXT: Record<string, string[]> = { New: ["Reviewing"], Reviewing: ["Approved", "Declined"] };
/** A claim only moves forward, and the customer hears about each step. */
export async function moveClaim(claimId: string, to: string, actor = "Admin") {
  await tx(async (q) => {
    const [k] = await q("select * from claims where id=$1 for update", [claimId]);
    must(k && NEXT[k.status]?.includes(to), "That claim's status has already changed.");
    await q("update claims set status=$1 where id=$2", [to, claimId]);
    await event(q, k.policy_id, to === "Reviewing" ? "Claim in review" : `Claim ${to.toLowerCase()}`, `${k.number}.`, actor);
  });
  const [k] = await query("select * from claims where id=$1", [claimId]);
  await notify(k.policy_id, `Claim ${k.number}: status update`, to === "Reviewing" ? "Your claim is in review with an adjuster." : `Your claim was ${to.toLowerCase()}. Log in to view the decision.`);
}
export const listClaims = (policyId?: string, customerId?: string) =>
  query(`select k.*, v.name as cover, v.insured_value, c.business, c.id as customer_id, array(select f.id from claim_photos f where f.claim_id=k.id order by f.created_at, f.id) as photos from claims k join coverages v on v.id=k.coverage_id join policies p on p.id=k.policy_id join customers c on c.id=p.customer_id ${policyId ? "where k.policy_id=$1" : customerId ? "where p.customer_id=$1" : ""} order by k.created_at desc`, policyId ? [policyId] : customerId ? [customerId] : []);

/** Start dates moved into the past. Someone should look at the evidence. */
export const changesToCheck = () =>
  query(`select l.*, c.business, c.id as customer_id from ledger l join policies p on p.id=l.policy_id join customers c on c.id=p.customer_id
    where l.type='correction' and (l.calc->>'newFrom') < (l.calc->>'oldFrom') and (l.calc->>'newFrom') < left(l.created_at,10) and not exists (select 1 from checked k where k.entry_id=l.id) order by l.seq desc`);
export const markChecked = (entryId: string, actor = "Admin") => tx(async (q) => {
  const [l] = await q("insert into checked select id,$2 from ledger where id=$1 on conflict do nothing returning entry_id", [entryId, now()]);
  must(l, "That change has already been reviewed.");
  const [e] = await q("select policy_id, title from ledger where id=$1", [entryId]);
  await event(q, e.policy_id, "Backdated effective date reviewed", `${e.title}. The evidence was accepted.`, actor);
});
/** Nothing is sold without a yes to the terms. It joins the quote's history, which can't be edited. */
export async function agreeTerms(quoteId: string, version: string, actor: string, onBehalf = false) {
  const title = `${onBehalf ? "Client agreed" : "Agreed"} to the terms (${version})`;
  await query("insert into quote_events (quote_id,title,actor,created_at) select $1,$2,$3,$4 where not exists (select 1 from quote_events where quote_id=$1 and title=$2 and actor=$3)", [quoteId, title, actor, now()]);
}
export const quotesToReview = () => query<Quote>(`${SELECT} where q.review='needed' and q.status='open' order by q.updated_at`);

export type Stage = { label: string; urgent: boolean };
export function stageOf(quotes: Quote[], policies: Row[]): Stage {
  const p = policies[0], owed = policies.reduce((n, x) => n + (x.status === "active" ? Math.max(0, x.balance) : 0), 0);
  if (p && (p.status !== "cancelled" || !quotes.some((q) => q.status === "open"))) return p.status === "cancelled" ? { label: "Canceled", urgent: false } : owed > 0 ? { label: `Balance due ${money(owed)}`, urgent: true } : { label: "Active", urgent: false };
  const open = quotes.filter((q) => q.status === "open"), last = open[open.length - 1];
  if (!last) return { label: "No open quote", urgent: false };
  if (last.review === "needed") return { label: "In underwriting", urgent: true };
  if (last.review === "declined") return { label: "Declined", urgent: false };
  const priced = open.filter((q) => q.step >= 3).length;
  if (priced) return { label: priced === 1 ? "Quoted" : `Quoted, ${priced} options`, urgent: true };
  return { label: `Incomplete, ${["business", "coverage", "limits"][last.step]}`, urgent: true };
}

/** Whether a quote could be paid for right now: priced, not held for a check, in date, and not starting in the past. */
export const buyable = (q: Quote, t = today()) => q.status === "open" && q.step >= 3 && (q.review === "none" || q.review === "approved") && Boolean(q.expires_on && q.expires_on >= t) && (q.answers.start ?? "") >= t;

/** Everyone we've sold to or could sell to, and where they are. */
export async function customers(filter: { brokerId?: string; agentId?: string } = {}) {
  const [cs, qs, ps, us] = await Promise.all([
    query("select c.*, b.name as broker, u.name as agent from customers c left join brokers b on b.id=c.broker_id left join broker_users u on u.id=c.agent_id order by c.created_at desc, c.id"),
    query<Quote>(`${SELECT} order by q.created_at`), listPolicies(), Promise.resolve(null),
  ]);
  return cs.filter((c) => (!filter.brokerId || c.broker_id === filter.brokerId) && (!filter.agentId || c.agent_id === filter.agentId)).map((c) => {
    const quotes = qs.filter((q) => q.customer_id === c.id), policies = ps.filter((p) => p.customer_id === c.id);
    const open = quotes.filter((q) => q.status === "open" && q.step >= 3 && q.review !== "declined");
    const t = today(), active = policies.filter((p) => p.status === "active" && !p.upcoming && !(p.renewed && p.end_date <= t));
    return { ...c, quotes, policies, stage: stageOf(quotes, policies), waiting: active.length ? 0 : Math.max(0, ...open.map((q) => quoteTotal(q))),
      ready: active.length ? 0 : Math.max(0, ...open.filter((q) => buyable(q)).map((q) => quoteTotal(q))),
      active, collected: policies.reduce((n, p) => n + p.collected, 0) } as Row;
  });
}

export type Todo = { what: string; why: string; to: string; rank: number };
/** What a broker should act on, most pressing first: money owed, then policies about to end, then quotes to close. */
export function brokerTodo(list: Row[], t = today(), change = true): Todo[] {
  return list.flatMap((c): Todo[] => {
    const owed = c.policies.filter((p: Row) => p.status === "active" && p.balance > 0).map((p: Row) => ({ what: `${c.business}: collect ${money(p.balance)}`, why: `Balance due on ${p.number}`, to: `/policies/${p.id}`, rank: 0 }));
    const ending = c.active.filter((p: Row) => !p.renewed && p.end_date > t && daysBetween(t, p.end_date) <= 60).map((p: Row) => ({ what: `${c.business}: renew`, why: `Expires ${niceDate(p.end_date)}, in ${plural(daysBetween(t, p.end_date), "day")}`, to: change ? `/policies/${p.id}/renew` : `/policies/${p.id}`, rank: 1 + daysBetween(t, p.end_date) / 1000 }));
    if (c.active.length) return [...owed, ...ending];
    const open = c.quotes.filter((q: Quote) => q.status === "open"), last = open[open.length - 1], to = `/broker/clients/${c.id}`;
    if (!last || last.review === "needed") return owed;
    if (c.ready) return [...owed, { what: `${c.business}: close the quote`, why: `Quoted, up to ${money(c.ready)}`, to, rank: 2 }];
    return last.step < 3 ? [...owed, { what: `${c.business}: finish the quote`, why: stageOf(c.quotes, c.policies).label, to, rank: 3 }] : owed;
  }).sort((a, b) => a.rank - b.rank);
}

/** Customers with a policy in force on a day, the same count the dashboard shows. A canceled policy counts until its last day. */
export const insured = (list: Row[], t = today()) => list.filter((c) => c.policies.some((p: any) => p.start_date <= t && t < (p.cancelled_on && p.cancelled_on < p.end_date ? p.cancelled_on : p.end_date) && ["active", "cancelled"].includes(p.status))).length;

/** How far each customer's furthest quote got. The gap between two steps is where the sale was lost. */
export function funnel(list: Row[]) {
  const far = list.filter((c) => c.quotes.length).map((c) => (c.quotes.some((q: Quote) => q.status === "bought") ? 4 : Math.max(...c.quotes.map((q: Quote) => q.step))));
  const reached = [0, 1, 2, 3, 4].map((s) => far.filter((f) => f >= s).length);
  // A step's bar counts the people who saw that page. "Stopped" is how many never finished it.
  const names = ["Business", "Coverage", "Limits", "Quote"];
  const steps = names.map((name, i) => ({ name, saw: reached[i], stopped: reached[i] - reached[i + 1] }));
  const worst = steps.reduce((a, b) => (b.stopped > a.stopped ? b : a), steps[0]);
  return { steps, bought: reached[4], started: reached[0], worst };
}

export const quoteEvents = (customerId: string) => query("select e.*, q.number, q.label from quote_events e join quotes q on q.id=e.quote_id where q.customer_id=$1 order by e.seq desc", [customerId]);
export const team = (brokerId: string) => query("select * from broker_users where broker_id=$1 order by created_at, id", [brokerId]);

/** Fictional brokers and leads. Added beside whatever is already there, and never twice. */
async function ensureBook() {
  await tx(async (q) => {
    if (process.env.DATABASE_URL) await q("select pg_advisory_xact_lock(727402)");
    if ((await q("select 1 from brokers limit 1")).length) return;
    const t0 = today(), at = (d: number, h = 10) => `${addDays(t0, -d)}T${String(h).padStart(2, "0")}:00:00.000Z`;
    for (const p of await q("select p.*, c.id as cid from policies p join customers c on c.id=p.customer_id where p.status in ('active','cancelled')"))
      await insertQuote(q, p.cid, "Customer", {}, 3, "Quote", p.created_at, "bought", p.id);
    const bay = id("bro"), harbor = id("bro");
    await q("insert into brokers values ($1,'Bayside Brokers',1000,$3),($2,'Harbor Street Insurance',1000,$3)", [bay, harbor, at(200)]);
    const user = async (b: string, name: string, email: string, role: string, h: number) => { const u = id("usr"); await q("insert into broker_users values ($1,$2,$3,$4,$5,$6)", [u, b, name, email, role, at(200, h)]); return u; };
    const dana = await user(bay, "Dana Ruiz", "dana@bayside.example", "owner", 8), leo = await user(bay, "Leo Park", "leo@bayside.example", "agent", 9);
    await user(bay, "Priya Nair", "priya@bayside.example", "assistant", 10);
    const omar = await user(harbor, "Omar Haddad", "omar@harbor.example", "owner", 8);
    await q(LICENSES_SQL);
    const place: Answers = { street: "418 Juniper Street", city: "Oakland", state: "CA", zip: "94607", tenure: "rent" };
    const more = (...ks: [ProductKey, number, string?][]) => ks.map(([k, value, name]): [ProductKey, string, number] => [k, name ?? PRODUCTS[k].label, value]);
    const covered = async (business: string, owner: string, email: string, trade: string, days: number, value: number, extra: [ProductKey, string, number][], broker: string, agent: string, by: string) => {
      const { policy, total } = await insertPolicy(q, { business, owner, email, start: addDays(t0, -days), insuredValue: value, more: extra, by }, at(days, 9));
      await seedPaid(q, policy.id, total, at(days));
      const [c] = await q("update customers set broker_id=$1, agent_id=$2, trade=$4, address='22 Alder Avenue, Oakland, CA 94610' where email=$3 returning id", [broker, agent, email, trade]);
      await insertQuote(q, c.id, owner, {}, 3, "Quote", at(days, 8), "bought", policy.id);
      return policy.id as string;
    };
    const claimed = async (policyId: string, product: ProductKey, ago: number, what: string, estimate: number, status: string) => {
      const [c] = await q("select id, name from coverages where policy_id=$1 and product=$2", [policyId, product]), n = number().replace("Q-", "C-"), on = addDays(t0, -ago);
      await q("insert into claims (id,number,policy_id,coverage_id,happened_on,what,estimate,status,created_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [id("clm"), n, policyId, c.id, on, what, estimate, status, at(ago - 1)]);
      await event(q, policyId, "Loss reported", `${n}: ${c.name}, ${niceDate(on)}.`, "Customer", at(ago - 1));
      if (status === "Approved") await event(q, policyId, "Claim approved", `${n}.`, "Admin", at(ago - 4));
    };
    const crown = await covered("Crown Builders", "Nia Brooks", "nia@example.com", "Contractor", 319, 8_000_000, more(["liability", 200_000_000], ["auto", 5_500_000, "Pickup truck"], ["workers", 30_000_000]), bay, leo, "Leo Park");
    const harvest = await covered("Harvest House Cafe", "Sofia Marin", "sofia@example.com", "Restaurant", 208, 6_000_000, more(["liability", 100_000_000]), bay, dana, "Dana Ruiz");
    await covered("Hill Street Books", "Marcus Hill", "marcus@example.com", "Retail shop", 100, 10_000_000, more(["cyber", 25_000_000]), bay, dana, "Dana Ruiz");
    await covered("Velvet Chair Furniture", "June Park", "june@example.com", "Retail shop", 40, 11_000_000, more(["auto", 3_000_000, "Box truck"]), harbor, omar, "Omar Haddad");
    await claimed(crown, "auto", 74, "Rear bumper and tailgate damaged in a parking lot collision.", 340_000, "Approved");
    await claimed(harvest, "property", 6, "Burst pipe damaged flour stock and a prep table.", 285_000, "New");
    const lead = async (business: string, owner: string, email: string, trade: string, days: number, step: number, a: Answers, broker: string | null = null, agent: string | null = null, by = "Customer") => {
      const c = id("cus");
      await q("insert into customers (id,business,owner,email,created_at,trade,broker_id,agent_id,address) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [c, business, owner, email, at(days), trade, broker, agent, step ? "418 Juniper Street, Oakland, CA 94607" : null]);
      const quoteId = await insertQuote(q, c, by, a, step, "Quote", at(days));
      for (let s = 1; s <= step; s++) await mark(q, quoteId, ["", "Business details added", "Coverage selected", "Quoted"][s], by, at(days, 10 + s));
      return { c, quoteId };
    };
    const soon = addDays(t0, 7), priced: Answers = { ...place, covers: ["property"], property: 9_000_000, start: soon, sprinklers: "yes", claims: "no" };
    const peach = await lead("Peach and Co", "Rosalind Vega", "rosalind@example.com", "Retail shop", 2, 3, priced, bay, dana, "Dana Ruiz");
    await q("update quotes set label='Property only' where id=$1", [peach.quoteId]);
    await insertQuote(q, peach.c, "Dana Ruiz", { ...priced, covers: ["property", "liability", "cyber"], liability: DEFAULTS.liability, cyber: DEFAULTS.cyber }, 3, "Property, liability and cyber", at(1));
    await lead("Maple Lane Deli", "Mika Sato", "mika@example.com", "Restaurant", 1, 2, { ...place, covers: ["property", "liability"] }, bay, leo);
    await lead("Cole Electric", "Ines Cole", "ines@example.com", "Contractor", 1, 2, { ...place, covers: suggested("Contractor") });
    await lead("Walsh Tile and Stone", "Dee Walsh", "dee@example.com", "Contractor", 3, 2, { ...place, covers: ["property", "auto"] });
    await lead("Khan and Partners", "Zara Khan", "zara@example.com", "Professional office", 4, 2, { ...place, covers: ["liability", "cyber"] });
    await lead("Bloom Flowers", "Tess Novak", "tess@example.com", "Retail shop", 5, 1, { ...place });
    await lead("Corner Couriers", "Andre Bell", "andre@example.com", "Delivery company", 6, 0, {});
    await lead("Rao Logistics", "Priti Rao", "priti@example.com", "Delivery company", 2, 3, { ...place, covers: ["auto", "workers"], vehicleName: "Cargo van", vehicle: DEFAULTS.vehicle, payroll: DEFAULTS.payroll, start: soon, claims: "no" });
    const burnt = await lead("Copper Room Grill", "Will Hart", "will@example.com", "Restaurant", 1, 3, { ...place, covers: ["property"], property: 14_000_000, start: soon, sprinklers: "no", claims: "yes" });
    await q("update quotes set review='needed' where id=$1", [burnt.quoteId]);
  });
}
export async function ensureSample() { await resetDemo(true); await ensureBook(); }
export async function resetAll(actor = "Admin") {
  await resetDemo();
  await query("delete from state_rules");
  await query(RULES_SQL);
  await resetPrices();
  await ensureBook();
  await note(null, "Sample data reset", "All customers, quotes, policies and rates were replaced with sample data.", actor);
}
