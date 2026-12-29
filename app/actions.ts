"use server";
import * as prices from "@/lib/prices";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as s from "@/lib/services";
import * as v from "@/lib/sales";
import * as ai from "@/lib/ai";
import { setLicense, setRule } from "@/lib/market";
import { query } from "@/lib/db";
import { actor, canChange, canSee, clearSession, getMe, home, requireAdmin, requireBroker, requireHolder, place, requireMe, setSession, type Me } from "@/lib/session";
import { addStaff, may, refusal, removeStaff, setRole, signInStaff, type Job } from "@/lib/staff";
import { inviteCode, readInvite } from "@/lib/share";
import { addPhotos, readPhotos } from "@/lib/photos";
import * as r from "@/lib/renew";
import * as desk from "@/lib/desk";
import { TERMS } from "@/lib/legal";
import { niceDate, type ProductKey } from "@/lib/pricing";
import type { Answers } from "@/lib/quote";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim().slice(0, 600);
const cents = (f: FormData, k: string) => Math.round(Number(str(f, k).replace(/[$,\s]/g, "")) * 100);
const link = (path: string, k: string, m: string) => `${path}${path.includes("?") ? "&" : "?"}${k}=${encodeURIComponent(m)}`;

/** Does the work, then opens a page with a success note or an error the person can fix. */
async function run(back: string, work: () => Promise<{ to: string; ok?: string }>): Promise<never> {
  let url: string;
  try {
    const r = await work();
    url = r.ok ? link(r.to, "ok", r.ok) : r.to;
  } catch (e) {
    if (!(e instanceof s.UserError)) console.error(e);
    url = link(back, "error", e instanceof s.UserError ? e.message : "The request couldn't be completed. No changes were made. Try again.");
  }
  revalidatePath("/", "layout");
  redirect(url);
}
async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}
const inviteLink = async (quoteId: string) => `${await origin()}/invite/${inviteCode(quoteId)}`;
/** Someone's address, only to slow down guessing. It's scrambled before it's stored. */
const from = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
/** Staff whose role covers the job. Everyone else goes back with the reason. */
async function staff(job: Job, back: string) {
  const me = await requireAdmin();
  if (!may(me.staff, job)) redirect(link(back, "error", refusal(me.staff)));
  return actor(me);
}
async function policyFor(id: string, change = true, job: Job = "cover"): Promise<Me> {
  const me = await requireMe();
  const [c] = await query("select c.* from customers c join policies p on p.customer_id=c.id where p.id=$1", [id]);
  if (!c || !canSee(me, c as any)) redirect(home(me));
  if (change && !canChange(me, job)) redirect(me.role === "admin" ? link(`/policies/${id}`, "error", refusal(me.staff)) : home(me));
  return me;
}
async function quoteFor(id: string, change = false) {
  const me = await requireMe(), x = await v.getQuote(id);
  if (!x || !canSee(me, { id: x.customer_id, broker_id: x.broker_id, agent_id: x.agent_id })) redirect(home(me));
  if (me.role === "admin" && !canChange(me)) redirect(link(`/admin/customers/${x.customer_id}`, "error", refusal(me.staff)));
  if (change && !canChange(me)) redirect(home(me));
  return { me, x };
}
/** A broker needs their own license. Customers and staff don't. */
const seller = (me: Me) => (me.role === "broker" ? me.user : undefined);
const policyHome = (me: Me, id: string) => (me.role === "holder" ? "/cover" : `/policies/${id}`);

/** Customers and brokers are sample accounts, so they need no password. Staff do. A visitor can only look. */
export async function signIn(f: FormData) {
  const as = str(f, "as"), email = str(f, "email");
  if (as === "visitor") { await setSession({ role: "admin", id: "visitor", pin: "" }); redirect("/admin/dashboard"); }
  if (as === "admin") return run("/signin?as=admin", async () => { await setSession({ role: "admin", ...(await signInStaff(email, String(f.get("password") ?? "").slice(0, 200), await from())) }); return { to: "/admin/dashboard" }; });
  const to = str(f, "to"), back = as === "broker" ? "/signin?as=broker" : to ? `/signin?to=${encodeURIComponent(to)}` : "/signin";
  await run(back, async () => {
    const found = await v.whoHas(email);
    if (as === "broker") {
      s.must(found?.kind !== "customer", "That email belongs to a customer account. An email can be a customer or a broker, not both.");
      s.must(found, "No broker account with that email. Select a sample account below.");
      await setSession({ role: "broker", id: found.id });
      return { to: "/broker" };
    }
    s.must(found?.kind !== "broker", "That email belongs to a broker account. Use the broker login.");
    s.must(found, "No customer account with that email. Get a quote, or select a sample account below.");
    await setSession({ role: "holder", id: found.id });
    return { to: place(f.get("to")) };
  });
}
export async function signOut() { await clearSession(); redirect("/"); }

/** The four questions, sent in one go. If an answer is refused after the account exists, they land on the page that asks it. */
export async function quick(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const broker = f.get("by") === "broker" ? (await requireBroker()).user : undefined, who = broker ? broker.name : "Customer";
  let to = "", id = "";
  try {
    let a: Answers;
    try { a = JSON.parse(String(f.get("answers"))); } catch { a = null as never; }
    s.must(a && typeof a === "object", "The answers couldn't be read. Try again.");
    a = { ...a, street: str(f, "street"), city: str(f, "city"), zip: str(f, "zip") };
    s.must(/^\d{5}$/.test(a.zip!), "Enter a 5-digit ZIP code.");
    s.must(str(f, "list") === String((await prices.liveList()).version), "Rates changed while this page was open. Reload to update the quote. Your answers are saved.");
    const old = broker && str(f, "customerId");
    const r = old ? await v.quoteClient(old, broker) : await v.startQuote({ trade: str(f, "trade"), business: str(f, "business"), owner: str(f, "owner"), email: str(f, "email") }, broker);
    id = r.quoteId;
    if (!broker) await setSession({ role: "holder", id: r.customerId });
    await desk.tally("started");
    for (const step of [1, 2, 3]) { to = `/quote/${id}?step=${step}`; await v.saveStep(id, step, a, who); }
    to = `/quote/${id}?step=4`;
  } catch (e) {
    if (!(e instanceof s.UserError)) throw e;
    if (!id) return { error: e.message };
    to += `&error=${encodeURIComponent(e.message)}`;
  }
  redirect(to);
}
export async function saveStep(f: FormData) {
  const id = str(f, "quoteId"), step = Number(str(f, "step"));
  const { me } = await quoteFor(id);
  await run(`/quote/${id}?step=${step}`, async () => {
    let a: Answers;
    try { a = JSON.parse(String(f.get("answers"))); } catch { throw new s.UserError("The answers couldn't be read. Try again."); }
    await v.saveStep(id, step, a, actor(me));
    return { to: `/quote/${id}?step=${step + 1}` };
  });
}
export async function buy(f: FormData) {
  const id = str(f, "quoteId");
  await requireHolder();
  const { me } = await quoteFor(id);
  await run(`/quote/${id}?step=4`, async () => {
    s.must(f.get("agree") === "on", "Accept the terms to continue.");
    await v.agreeTerms(id, TERMS, actor(me));
    return { to: await s.startPayment(await v.buyQuote(id, actor(me)), await origin(), `/quote/${id}?step=4`) };
  });
}
/** A broker or admin puts the policy in force now. The customer gets the bill. */
export async function issue(f: FormData) {
  const id = str(f, "quoteId"), { me } = await quoteFor(id, true);
  if (me.role === "holder") redirect(home(me));
  await run(`/quote/${id}?step=4`, async () => {
    s.must(f.get("agree") === "on", "Confirm that your client accepted the terms.");
    await v.agreeTerms(id, TERMS, actor(me), true);
    return { to: `/policies/${await v.buyQuote(id, actor(me), true, seller(me))}`, ok: "Policy issued and client billed." };
  });
}
/** The broker enters who the client is. The client gets a link and completes the quote. */
export async function invite(f: FormData) {
  const { user } = await requireBroker(), base = await origin();
  await run("/broker/invite", async () => {
    const r = await v.inviteClient({ trade: str(f, "trade"), business: str(f, "business"), owner: str(f, "owner"), email: str(f, "email") }, user, (id) => `${base}/invite/${inviteCode(id)}`);
    await desk.tally("started");
    return { to: `/broker/clients/${r.customerId}`, ok: `Invitation sent to ${str(f, "owner")}.` };
  });
}
/** Opens the client's own account from the link their broker sent. */
export async function acceptInvite(f: FormData) {
  const id = readInvite(str(f, "code")), x = id && (await v.getQuote(id));
  if (!x || x.status !== "open") redirect("/signin");
  await setSession({ role: "holder", id: x.customer_id });
  const open = (await v.quotesFor(x.customer_id)).filter((q) => q.status === "open");
  redirect(open.length > 1 ? "/cover/quotes" : `/quote/${x.id}`);
}
export async function sendQuote(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id, true);
  const back = me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => { await v.sendQuote(id, actor(me), seller(me), await inviteLink(id)); return { to: back, ok: `Quote ${x.number} sent to ${x.owner}.` }; });
}
export async function nudge(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id, true);
  const back = me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => { await v.nudge(id, actor(me), await inviteLink(id)); return { to: back, ok: `Reminder sent to ${x.owner}.` }; });
}
export async function copyQuote(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id);
  const back = me.role === "holder" ? "/cover/quotes" : me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => ({ to: `/quote/${await v.copyQuote(id, str(f, "label"), actor(me))}?step=2` }));
}
/** Starts again after a cancellation. */
export async function requote(f: FormData) {
  const me = await requireMe(), id = me.role === "holder" ? me.customer.id : str(f, "customerId");
  const [c] = await query("select * from customers where id=$1", [id]);
  if (!c || !canSee(me, c as any)) redirect(home(me));
  if (me.role === "admin" && !canChange(me)) redirect(link(`/admin/customers/${id}`, "error", refusal(me.staff)));
  await run(me.role === "holder" ? "/cover" : me.role === "admin" ? `/admin/customers/${id}` : `/broker/clients/${id}`, async () => ({ to: `/quote/${await v.requote(id, actor(me))}` }));
}
export async function review(f: FormData) {
  const by = await staff("cover", "/admin/checks");
  const yes = f.get("decision") === "approved";
  await run("/admin/checks", async () => { await v.reviewQuote(str(f, "quoteId"), yes ? "approved" : "declined", by); return { to: "/admin/checks", ok: yes ? "Approved. The quote can now be issued." : "Declined." }; });
}
export async function checkChange(f: FormData) {
  const by = await staff("cover", "/admin/checks");
  await run("/admin/checks", async () => { await v.markChecked(str(f, "entryId"), by); return { to: "/admin/checks", ok: "Change accepted." }; });
}

export async function changeStart(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/start-date`, async () => {
    const target = str(f, "target"), opts = { actor: actor(me), noLosses: f.get("noLosses") === "on" };
    if (target === "policy") await s.correctStart(id, str(f, "from"), str(f, "reason"), opts);
    else await s.correctDate(id, target, str(f, "from"), str(f, "reason"), opts);
    return { to: policyHome(me, id), ok: "Effective date corrected." };
  });
}
export async function addCover(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/add`, async () => {
    await s.addCoverage(id, { product: str(f, "product") as ProductKey, name: str(f, "name"), insuredValue: cents(f, "value"), from: str(f, "from"), rate: f.get("rate") === null ? undefined : Number(str(f, "rate")) }, actor(me), seller(me));
    return { to: policyHome(me, id), ok: "Coverage added." };
  });
}
export async function changeCover(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id), removing = f.get("mode") === "remove";
  await run(`/policies/${id}/change`, async () => {
    await s.changeCover(id, str(f, "coverageId"), { from: str(f, "from"), reason: str(f, "reason"), insuredValue: removing ? undefined : cents(f, "value") }, actor(me));
    return { to: policyHome(me, id), ok: removing ? "Coverage removed." : "Limit changed." };
  });
}
export async function cancel(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/cancel`, async () => { await s.cancelPolicy(id, str(f, "on"), str(f, "reason"), actor(me)); return { to: policyHome(me, id), ok: "Policy canceled." }; });
}
/** Puts a certificate on record, so anyone on the policy can see who holds one. */
export async function issueCertificate(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id), holder = str(f, "holder").slice(0, 160);
  await run(`/policies/${id}/certificate`, async () => { await s.issueCertificate(id, holder, actor(me)); return { to: `/policies/${id}/certificate`, ok: `Certificate issued to ${holder}.` }; });
}
export async function sendBill(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id, true, "bill");
  if (me.role === "holder") redirect(home(me));
  await run(`/policies/${id}`, async () => { await s.sendBill(id, actor(me), `${await origin()}/signin`); return { to: `/policies/${id}`, ok: "Payment link sent to the customer." }; });
}
export async function refund(f: FormData) {
  const id = str(f, "policyId"), by = await staff("money", `/policies/${id}`);
  await run(`/policies/${id}`, async () => { await s.sendRefund(id, by); return { to: `/policies/${id}`, ok: "Refund processed." }; });
}
export async function pay(f: FormData) {
  await requireHolder();
  const id = str(f, "policyId");
  await policyFor(id);
  await run("/cover", async () => ({ to: await s.startPayment(id, await origin(), "/cover") }));
}
export async function claim(f: FormData) {
  await requireHolder();
  const id = str(f, "policyId");
  await policyFor(id);
  await run(`/cover/claims?policy=${encodeURIComponent(id)}`, async () => {
    const n = await v.reportLoss({ policyId: id, coverageId: str(f, "coverageId"), on: str(f, "on"), what: str(f, "what"), estimate: cents(f, "estimate") }, await readPhotos(f.getAll("photos")));
    return { to: "/cover/claims", ok: `Claim submitted: ${n}.` };
  });
}
export async function claimPhotos(f: FormData) {
  const me = await requireHolder();
  await run("/cover/claims", async () => { await addPhotos(me.customer.id, str(f, "claimId"), await readPhotos(f.getAll("photos"))); return { to: "/cover/claims", ok: "Photos added." }; });
}
/** A customer pays for the next term now. A broker or staff member renews it for them, and the client is billed. */
export async function renewPolicy(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id), mine = me.role === "holder", back = mine ? "/cover/renewal" : `/policies/${id}/renew`;
  await run(back, async () => {
    s.must(f.get("agree") === "on", mine ? "Accept the terms to continue." : "Confirm that your client accepted the terms.");
    const amounts = Object.fromEntries([...f.keys()].filter((k) => k.startsWith("amount_")).map((k) => [k.slice(7), cents(f, k)]));
    const next = await r.renew(id, { amounts, shown: Number(str(f, "shown")), terms: TERMS, actor: actor(me), issue: !mine, seller: seller(me) });
    return mine ? { to: await s.startPayment(next, await origin(), back) } : { to: back, ok: "Policy renewed and client billed." };
  });
}
export async function offerRenewal(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id), back = `/policies/${id}/renew`;
  if (me.role === "holder") redirect(home(me));
  await run(back, async () => { await r.offerRenewal(id, actor(me), `${await origin()}/signin?to=renewal`); return { to: back, ok: "Renewal offer sent to the customer." }; });
}
export async function moveClaim(f: FormData) {
  const by = await staff("cover", "/admin/claims");
  await run("/admin/claims", async () => { await v.moveClaim(str(f, "claimId"), str(f, "to"), by); return { to: "/admin/claims", ok: "Claim updated and customer notified." }; });
}
/** Only for payments that were created without Stripe. */
export async function simulate(f: FormData) {
  const [p] = await query("select x.*, l.start_date, l.renews, l.status as policy_status from payments x join policies l on l.id=x.policy_id where x.id=$1", [str(f, "paymentId")]);
  if (!p || p.provider !== "simulated" || p.direction !== "payment") redirect("/");
  await policyFor(p.policy_id);
  const good = str(f, "result") === "succeeded";
  const [x] = await query("select id from quotes where policy_id=$1 and status='open'", [p.policy_id]);
  const renewal = p.renews && p.start_date > s.today();
  await run(x ? `/quote/${x.id}?step=4` : renewal ? "/cover/renewal" : "/cover", async () => {
    s.must(p.status !== "expired", "That checkout has expired. Start a new payment.");
    await s.settle(p.id, good ? "succeeded" : "failed", "sim_" + p.id.slice(4));
    s.must(good, "The card was declined. Nothing was taken.");
    if (renewal) return { to: "/cover/renewal", ok: "Payment received. The next term is confirmed." };
    return { to: "/cover", ok: x ? `Payment received. ${p.start_date > s.today() ? `Coverage starts ${niceDate(p.start_date)}.` : "Your policy is active."}` : "Payment received." };
  });
}
/** Asks Stripe again and records the payment only if Stripe confirms it. */
export async function recordMissing(f: FormData) {
  await staff("money", "/admin/money");
  await run("/admin/money", async () => {
    const p = await s.syncSession(str(f, "paymentId"));
    s.must(p?.status === "succeeded", "Stripe doesn't confirm that payment, so nothing was changed.");
    return { to: "/admin/money", ok: "Payment recorded." };
  });
}
export async function reset() {
  const by = await staff("people", "/admin");
  await run("/admin", async () => { await v.resetAll(by); return { to: "/admin", ok: "Sample data reset." }; });
}
export async function brokerQuoteDone(f: FormData) {
  await requireBroker();
  const { x } = await quoteFor(str(f, "quoteId"));
  redirect(`/broker/clients/${x.customer_id}`);
}
export async function savePrices(f: FormData) {
  const by = await staff("prices", "/admin/products");
  await run("/admin/products", async () => { await prices.saveDraft(prices.readRates((k) => str(f, k)), str(f, "reason"), by); return { to: "/admin/products", ok: "Draft saved. Nothing changes for customers until the owner approves it." }; });
}
export async function decidePrices(f: FormData) {
  const go = f.get("do") !== "drop", by = await staff(go ? "rules" : "prices", "/admin/products"), id = str(f, "listId");
  await run("/admin/products", async () => {
    if (!go) {
      // A draft can be thrown away by whoever can write one. Stopping an approved change is the owner's call.
      if ((await prices.nextList())?.status === "approved") await staff("rules", "/admin/products");
      await prices.dropList(id, by);
      return { to: "/admin/products", ok: "Change withdrawn. Live rates haven't changed." };
    }
    const from = str(f, "from"), n = await prices.approveList(id, str(f, "seen"), from, f.get("checked") === "on", by);
    return { to: "/admin/products", ok: from <= s.today() ? `Rate list ${n} is live.` : `Approved. Rate list ${n} takes effect ${niceDate(from)}.` };
  });
}
export async function saveRule(f: FormData) {
  const by = await staff("rules", "/admin/compliance");
  await run("/admin/compliance", async () => { await setRule(str(f, "state"), str(f, "product"), str(f, "status"), by); return { to: "/admin/compliance", ok: "Rule saved." }; });
}
export async function saveLicense(f: FormData) {
  const by = await staff("rules", "/admin/compliance");
  await run("/admin/compliance", async () => { await setLicense(str(f, "userId"), str(f, "state"), str(f, "expires"), by); return { to: "/admin/compliance", ok: "License saved." }; });
}
export async function makeKey(_: { key?: string; error?: string }, f: FormData): Promise<{ key?: string; error?: string }> {
  const me = await requireHolder();
  try {
    const key = await ai.makeKey(me.customer, str(f, "name"), f.get("claims") === "on");
    revalidatePath("/cover/ai");
    return { key };
  } catch (e) {
    if (!(e instanceof s.UserError)) console.error(e);
    return { error: e instanceof s.UserError ? e.message : "The request couldn't be completed. Try again." };
  }
}
export async function dropKey(f: FormData) {
  const me = await requireHolder();
  await run("/cover/ai", async () => { await ai.dropKey(me.customer, str(f, "keyId")); return { to: "/cover/ai", ok: "Connection revoked." }; });
}
export async function sendDraft(f: FormData) {
  const me = await requireHolder(), id = str(f, "draftId");
  await run("/cover/claims", async () => {
    if (f.get("do") === "remove") { await ai.dropDraft(me.customer.id, id); return { to: "/cover/claims", ok: "Draft deleted." }; }
    s.must(f.get("checked") === "on", "Confirm the claim is accurate before submitting.");
    return { to: "/cover/claims", ok: `Claim submitted: ${await ai.sendDraft(me.customer.id, id, { coverageId: str(f, "coverageId"), on: str(f, "on"), what: str(f, "what"), estimate: cents(f, "estimate") })}.` };
  });
}

export async function newStaff(_: { password?: string; email?: string; error?: string }, f: FormData): Promise<{ password?: string; email?: string; error?: string }> {
  const me = await requireAdmin();
  try {
    s.must(may(me.staff, "people"), refusal(me.staff));
    const password = await addStaff({ name: str(f, "name"), email: str(f, "email"), role: str(f, "role") }, actor(me));
    revalidatePath("/admin/people");
    return { password, email: str(f, "email") };
  } catch (e) {
    if (!(e instanceof s.UserError)) console.error(e);
    return { error: e instanceof s.UserError ? e.message : "The request couldn't be completed. Try again." };
  }
}
export async function changeStaff(f: FormData) {
  const by = await staff("people", "/admin/people");
  await run("/admin/people", async () => {
    if (f.get("do") === "remove") { await removeStaff(str(f, "staffId"), by); return { to: "/admin/people", ok: "Account disabled." }; }
    await setRole(str(f, "staffId"), str(f, "role"), by);
    return { to: "/admin/people", ok: "Role changed." };
  });
}
export async function contact(f: FormData) {
  await run("/contact", async () => ({ to: "/contact", ok: `Message received, reference ${await desk.sendMessage({ email: str(f, "email"), topic: str(f, "topic"), body: String(f.get("body") ?? "").slice(0, 3000) }, await from())}.` }));
}
export async function answer(f: FormData) {
  const by = await staff("messages", "/admin/checks");
  await run("/admin/checks", async () => { await desk.answered(str(f, "messageId"), by); return { to: "/admin/checks", ok: "Message resolved." }; });
}
