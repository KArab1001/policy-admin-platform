"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as s from "@/lib/services";
import * as v from "@/lib/sales";
import * as ai from "@/lib/ai";
import { setLicense, setRule } from "@/lib/market";
import { query } from "@/lib/db";
import { actor, canChange, canSee, clearSession, getMe, home, requireAdmin, requireBroker, requireHolder, requireMe, setSession, type Me } from "@/lib/session";
import type { ProductKey } from "@/lib/pricing";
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
async function policyFor(id: string, change = true): Promise<Me> {
  const me = await requireMe();
  const [c] = await query("select c.* from customers c join policies p on p.customer_id=c.id where p.id=$1", [id]);
  if (!c || !canSee(me, c as any) || (change && !canChange(me))) redirect(home(me));
  return me;
}
async function quoteFor(id: string, change = false) {
  const me = await requireMe(), x = await v.getQuote(id);
  if (!x || !canSee(me, { id: x.customer_id, broker_id: x.broker_id, agent_id: x.agent_id }) || (change && !canChange(me))) redirect(home(me));
  return { me, x };
}
/** A broker needs their own license. Customers and staff don't. */
const seller = (me: Me) => (me.role === "broker" ? me.user : undefined);
const policyHome = (me: Me, id: string) => (me.role === "holder" ? "/cover" : `/policies/${id}`);

/** Demo sign-in: no password, because every account here is fictional. */
export async function signIn(f: FormData) {
  const as = str(f, "as"), email = str(f, "email");
  if (as === "admin") { await setSession({ role: "admin" }); redirect("/admin/dashboard"); }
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
    return { to: `/quote/${r.quoteId}?step=1` };
  });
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
  await run(`/quote/${id}?step=4`, async () => ({ to: await s.startPayment(await v.buyQuote(id, actor(me)), await origin(), `/quote/${id}?step=4`) }));
}
/** A broker or admin puts the policy in force now. The customer gets the bill. */
export async function issue(f: FormData) {
  const id = str(f, "quoteId"), { me } = await quoteFor(id, true);
  if (me.role === "holder") redirect(home(me));
  await run(`/quote/${id}?step=4`, async () => ({ to: `/policies/${await v.buyQuote(id, actor(me), true, seller(me))}`, ok: "Policy issued. The customer can see it and pay the premium." }));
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
  await requireAdmin();
  const yes = f.get("decision") === "approved";
  await run("/admin/checks", async () => { await v.reviewQuote(str(f, "quoteId"), yes ? "approved" : "declined"); return { to: "/admin/checks", ok: yes ? "Approved. The customer can buy it now." : "Declined." }; });
}
export async function checkChange(f: FormData) {
  await requireAdmin();
  await run("/admin/checks", async () => { await v.markChecked(str(f, "entryId")); return { to: "/admin/checks", ok: "Marked as checked." }; });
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
    await s.addCoverage(id, { product: str(f, "product") as ProductKey, name: str(f, "name"), insuredValue: cents(f, "value"), from: str(f, "from") }, actor(me), seller(me));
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
  const id = str(f, "policyId"), me = await policyFor(id);
  if (me.role === "holder") redirect(home(me));
  await run(`/policies/${id}`, async () => { await s.sendBill(id, actor(me), `${await origin()}/signin`); return { to: `/policies/${id}`, ok: "Payment link sent to the customer." }; });
}
export async function refund(f: FormData) {
  await requireAdmin();
  const id = str(f, "policyId");
  await run(`/policies/${id}`, async () => { await s.sendRefund(id); return { to: `/policies/${id}`, ok: "Refund processed." }; });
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
  await requireAdmin();
  await run("/admin/claims", async () => { await v.moveClaim(str(f, "claimId"), str(f, "to")); return { to: "/admin/claims", ok: "Claim updated. The customer has been told." }; });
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
  await requireAdmin();
  await run("/admin/money", async () => {
    const p = await s.syncSession(str(f, "paymentId"));
    s.must(p?.status === "succeeded", "Stripe doesn't confirm that payment, so nothing was changed.");
    return { to: "/admin/money", ok: "Payment recorded." };
  });
}
export async function reset() {
  await requireAdmin();
  await run("/admin", async () => { await v.resetAll(); return { to: "/admin", ok: "Sample data is back to the start." }; });
}
export async function brokerQuoteDone(f: FormData) {
  await requireBroker();
  const { x } = await quoteFor(str(f, "quoteId"));
  redirect(`/broker/clients/${x.customer_id}`);
}
export async function saveRule(f: FormData) {
  await requireAdmin();
  await run("/admin/compliance", async () => { await setRule(str(f, "state"), str(f, "product"), str(f, "status")); return { to: "/admin/compliance", ok: "Rule saved." }; });
}
export async function saveLicense(f: FormData) {
  await requireAdmin();
  await run("/admin/compliance", async () => { await setLicense(str(f, "userId"), str(f, "state"), str(f, "expires")); return { to: "/admin/compliance", ok: "License saved." }; });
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
