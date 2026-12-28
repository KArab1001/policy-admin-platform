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
import { actor, canChange, canSee, clearSession, getMe, home, requireAdmin, requireBroker, requireHolder, requireMe, setSession, type Me } from "@/lib/session";
import { addStaff, may, refusal, removeStaff, setRole, signInStaff, type Job } from "@/lib/staff";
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
    url = link(back, "error", e instanceof s.UserError ? e.message : "Something went wrong and nothing was changed. Please try again.");
  }
  revalidatePath("/", "layout");
  redirect(url);
}
async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}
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
  const back = as === "broker" ? "/signin?as=broker" : "/signin";
  await run(back, async () => {
    const found = await v.whoHas(email);
    if (as === "broker") {
      s.must(found?.kind !== "customer", "That email belongs to a customer account. An email can be a customer or a broker, not both.");
      s.must(found, "We don't know that broker email. Choose one of the sample accounts below.");
      await setSession({ role: "broker", id: found.id });
      return { to: "/broker" };
    }
    s.must(found?.kind !== "broker", "That email belongs to a broker account. Use the broker sign in.");
    s.must(found, "We don't know that email. Start a quote, or choose one of the sample accounts below.");
    await setSession({ role: "holder", id: found.id });
    return { to: "/cover" };
  });
}
export async function signOut() { await clearSession(); redirect("/"); }

export async function start(f: FormData) {
  const me = await getMe(), broker = me?.role === "broker" && f.get("by") === "broker" ? me.user : undefined;
  await run(broker ? "/broker/new" : "/get-started", async () => {
    const r = await v.startQuote({ trade: str(f, "trade"), business: str(f, "business"), owner: str(f, "owner"), email: str(f, "email") }, broker);
    if (!broker) await setSession({ role: "holder", id: r.customerId });
    await desk.tally("started");
    return { to: `/quote/${r.quoteId}?step=1` };
  });
}
/** The four questions, sent in one go. If an answer is refused after the account exists, they land on the page that asks it. */
export async function quick(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  let to = "", id = "";
  try {
    let a: Answers;
    try { a = JSON.parse(String(f.get("answers"))); } catch { a = null as never; }
    s.must(a && typeof a === "object", "Those answers didn't come through. Please try again.");
    a = { ...a, street: str(f, "street"), city: str(f, "city"), zip: str(f, "zip") };
    s.must(/^\d{5}$/.test(a.zip!), "ZIP codes have 5 numbers.");
    s.must(str(f, "list") === String((await prices.liveList()).version), "Our prices changed while you were here. Reload this page to see the new one. Your answers are kept.");
    const r = await v.startQuote({ trade: str(f, "trade"), business: str(f, "business"), owner: str(f, "owner"), email: str(f, "email") });
    id = r.quoteId;
    await setSession({ role: "holder", id: r.customerId });
    await desk.tally("started");
    for (const step of [1, 2, 3]) { to = `/quote/${id}?step=${step}`; await v.saveStep(id, step, a, "Customer"); }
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
    try { a = JSON.parse(String(f.get("answers"))); } catch { throw new s.UserError("Those answers didn't come through. Please try again."); }
    await v.saveStep(id, step, a, actor(me));
    return { to: `/quote/${id}?step=${step + 1}` };
  });
}
export async function buy(f: FormData) {
  const id = str(f, "quoteId");
  await requireHolder();
  const { me } = await quoteFor(id);
  await run(`/quote/${id}?step=4`, async () => {
    s.must(f.get("agree") === "on", "Tick the box to say you agree to the terms.");
    await v.agreeTerms(id, TERMS, actor(me));
    return { to: await s.startPayment(await v.buyQuote(id, actor(me)), await origin(), `/quote/${id}?step=4`) };
  });
}
/** A broker or admin puts the policy in force now. The customer gets the bill. */
export async function issue(f: FormData) {
  const id = str(f, "quoteId"), { me } = await quoteFor(id, true);
  if (me.role === "holder") redirect(home(me));
  await run(`/quote/${id}?step=4`, async () => {
    s.must(f.get("agree") === "on", "Tick the box to say your client agreed to the terms.");
    await v.agreeTerms(id, TERMS, actor(me), true);
    return { to: `/policies/${await v.buyQuote(id, actor(me), true, seller(me))}`, ok: "Policy issued. The customer can see it and pay the premium." };
  });
}
export async function sendQuote(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id, true);
  const back = me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => { await v.sendQuote(id, actor(me), seller(me)); return { to: back, ok: `Quote ${x.number} sent to ${x.owner}.` }; });
}
export async function nudge(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id, true);
  const back = me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => { await v.nudge(id, actor(me)); return { to: back, ok: `We emailed ${x.owner} a reminder to finish.` }; });
}
export async function copyQuote(f: FormData) {
  const id = str(f, "quoteId"), { me, x } = await quoteFor(id);
  const back = me.role === "holder" ? "/cover/quotes" : me.role === "admin" ? `/admin/customers/${x.customer_id}` : `/broker/clients/${x.customer_id}`;
  await run(back, async () => ({ to: `/quote/${await v.copyQuote(id, str(f, "label"), actor(me))}?step=2` }));
}
export async function review(f: FormData) {
  const by = await staff("cover", "/admin/checks");
  const yes = f.get("decision") === "approved";
  await run("/admin/checks", async () => { await v.reviewQuote(str(f, "quoteId"), yes ? "approved" : "declined", by); return { to: "/admin/checks", ok: yes ? "Approved. The customer can buy it now." : "Declined." }; });
}
export async function checkChange(f: FormData) {
  const by = await staff("cover", "/admin/checks");
  await run("/admin/checks", async () => { await v.markChecked(str(f, "entryId"), by); return { to: "/admin/checks", ok: "Marked as checked." }; });
}

export async function changeStart(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/start-date`, async () => {
    const target = str(f, "target"), opts = { actor: actor(me), noLosses: f.get("noLosses") === "on" };
    if (target === "policy") await s.correctStart(id, str(f, "from"), str(f, "reason"), opts);
    else await s.correctDate(id, target, str(f, "from"), str(f, "reason"), opts);
    return { to: policyHome(me, id), ok: "Start date corrected. The first bill is still on the statement." };
  });
}
export async function addCover(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/add`, async () => {
    await s.addCoverage(id, { product: str(f, "product") as ProductKey, name: str(f, "name"), insuredValue: cents(f, "value"), from: str(f, "from"), rate: f.get("rate") === null ? undefined : Number(str(f, "rate")) }, actor(me), seller(me));
    return { to: policyHome(me, id), ok: "The new cover is on the policy." };
  });
}
export async function changeCover(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id), removing = f.get("mode") === "remove";
  await run(`/policies/${id}/change`, async () => {
    await s.changeCover(id, str(f, "coverageId"), { from: str(f, "from"), reason: str(f, "reason"), insuredValue: removing ? undefined : cents(f, "value") }, actor(me));
    return { to: policyHome(me, id), ok: removing ? "Cover removed." : "Cover amount changed." };
  });
}
export async function cancel(f: FormData) {
  const id = str(f, "policyId"), me = await policyFor(id);
  await run(`/policies/${id}/cancel`, async () => { await s.cancelPolicy(id, str(f, "on"), str(f, "reason"), actor(me)); return { to: policyHome(me, id), ok: "Policy cancelled." }; });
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
  await run("/cover/claims", async () => {
    const n = await v.reportLoss({ policyId: id, coverageId: str(f, "coverageId"), on: str(f, "on"), what: str(f, "what"), estimate: cents(f, "estimate") });
    return { to: "/cover/claims", ok: `We have your claim, ${n}.` };
  });
}
export async function moveClaim(f: FormData) {
  const by = await staff("cover", "/admin/claims");
  await run("/admin/claims", async () => { await v.moveClaim(str(f, "claimId"), str(f, "to"), by); return { to: "/admin/claims", ok: "Claim updated. The customer has been told." }; });
}
/** Only for payments that were created without Stripe. */
export async function simulate(f: FormData) {
  const [p] = await query("select x.*, l.status as policy_status from payments x join policies l on l.id=x.policy_id where x.id=$1", [str(f, "paymentId")]);
  if (!p || p.provider !== "simulated" || p.direction !== "payment") redirect("/");
  await policyFor(p.policy_id);
  const good = str(f, "result") === "succeeded";
  const [x] = await query("select id from quotes where policy_id=$1 and status='open'", [p.policy_id]);
  await run(x ? `/quote/${x.id}?step=4` : "/cover", async () => {
    s.must(p.status !== "expired", "That checkout has expired. Start a new payment.");
    await s.settle(p.id, good ? "succeeded" : "failed", "sim_" + p.id.slice(4));
    s.must(good, "The card was declined. Nothing was taken.");
    return { to: "/cover", ok: x ? "Payment received. You're covered." : "Payment received." };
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
  await run("/admin", async () => { await v.resetAll(by); return { to: "/admin", ok: "Sample data is back to the start." }; });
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
      return { to: "/admin/products", ok: "Done. Your live prices haven't changed." };
    }
    const from = str(f, "from"), n = await prices.approveList(id, str(f, "seen"), from, f.get("checked") === "on", by);
    return { to: "/admin/products", ok: from <= s.today() ? `Price list ${n} is live.` : `Approved. Price list ${n} goes live on ${niceDate(from)}.` };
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
    return { error: e instanceof s.UserError ? e.message : "Something went wrong. Please try again." };
  }
}
export async function dropKey(f: FormData) {
  const me = await requireHolder();
  await run("/cover/ai", async () => { await ai.dropKey(me.customer, str(f, "keyId")); return { to: "/cover/ai", ok: "Switched off. It stops working now." }; });
}
export async function sendDraft(f: FormData) {
  const me = await requireHolder(), id = str(f, "draftId");
  await run("/cover/claims", async () => {
    if (f.get("do") === "remove") { await ai.dropDraft(me.customer.id, id); return { to: "/cover/claims", ok: "Draft removed. Nothing was sent." }; }
    s.must(f.get("checked") === "on", "Read it, then tick the box to say it's right.");
    return { to: "/cover/claims", ok: `We have your claim, ${await ai.sendDraft(me.customer.id, id, { coverageId: str(f, "coverageId"), on: str(f, "on"), what: str(f, "what"), estimate: cents(f, "estimate") })}.` };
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
    return { error: e instanceof s.UserError ? e.message : "Something went wrong. Please try again." };
  }
}
export async function changeStaff(f: FormData) {
  const by = await staff("people", "/admin/people");
  await run("/admin/people", async () => {
    if (f.get("do") === "remove") { await removeStaff(str(f, "staffId"), by); return { to: "/admin/people", ok: "Switched off. They're signed out now." }; }
    await setRole(str(f, "staffId"), str(f, "role"), by);
    return { to: "/admin/people", ok: "Role changed." };
  });
}
export async function contact(f: FormData) {
  await run("/contact", async () => ({ to: "/contact", ok: `Thank you. We have your message, ${await desk.sendMessage({ email: str(f, "email"), topic: str(f, "topic"), body: String(f.get("body") ?? "").slice(0, 3000) }, await from())}.` }));
}
export async function answer(f: FormData) {
  const by = await staff("messages", "/admin/checks");
  await run("/admin/checks", async () => { await desk.answered(str(f, "messageId"), by); return { to: "/admin/checks", ok: "Marked as answered." }; });
}
