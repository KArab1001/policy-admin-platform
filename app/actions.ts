"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as s from "@/lib/services";
import { query } from "@/lib/db";
import { getSession, requireAny, requireBroker, setSession } from "@/lib/session";
import type { ProductKey } from "@/lib/pricing";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").slice(0, 300);
const dollars = (f: FormData, k: string) => Math.round(Number(str(f, k).replace(/[$,\s]/g, "")) * 100);

/** Runs the work, then goes to a page with either a success note or a fixable error. */
async function run(back: string, work: () => Promise<{ to: string; ok?: string }>) {
  let url: string;
  try {
    const r = await work();
    url = r.ok ? `${r.to}?ok=${encodeURIComponent(r.ok)}` : r.to;
  } catch (e) {
    if (!(e instanceof s.UserError)) console.error(e);
    url = `${back}?error=${encodeURIComponent(e instanceof s.UserError ? e.message : "Something went wrong and nothing was changed. Please try again.")}`;
  }
  revalidatePath("/", "layout");
  redirect(url);
}
async function canSee(policyId: string) {
  const me = await requireAny();
  if (me.role === "broker") return;
  const [p] = await query("select 1 from policies where id=$1 and customer_id=$2", [policyId, me.customerId]);
  if (!p) redirect("/studio");
}

export async function enter(f: FormData) {
  const who = str(f, "who");
  if (who === "broker") { await setSession({ role: "broker" }); redirect("/broker"); }
  const [c] = await query("select id from customers where id=$1", [who]);
  if (!c) redirect("/");
  await setSession({ role: "holder", customerId: c.id });
  redirect("/studio");
}
export async function issue(f: FormData) {
  await requireBroker();
  await run("/broker/new", async () => {
    const id = await s.issuePolicy({ business: str(f, "business").trim(), owner: str(f, "owner").trim(), email: str(f, "email").trim(), start: str(f, "start"), insuredValue: dollars(f, "value") });
    return { to: `/policies/${id}`, ok: "Policy issued. The premium is ready to pay." };
  });
}
export async function addCover(f: FormData) {
  await requireBroker();
  const id = str(f, "policyId");
  await run(`/policies/${id}`, async () => {
    await s.addCoverage(id, { product: str(f, "product") as ProductKey, name: str(f, "name"), insuredValue: dollars(f, "value"), from: str(f, "from") });
    return { to: `/policies/${id}`, ok: "Cover added." };
  });
}
export async function correct(f: FormData) {
  await requireBroker();
  const id = str(f, "policyId");
  await run(`/policies/${id}`, async () => {
    await s.correctDate(id, str(f, "coverageId"), str(f, "from"), str(f, "reason"));
    return { to: `/policies/${id}`, ok: "Date corrected. The original charge is still on the statement." };
  });
}
export async function cancel(f: FormData) {
  await requireBroker();
  const id = str(f, "policyId");
  await run(`/policies/${id}`, async () => {
    await s.cancelPolicy(id, str(f, "on"), str(f, "reason"));
    return { to: `/policies/${id}`, ok: "Policy cancelled." };
  });
}
export async function refund(f: FormData) {
  await requireBroker();
  const id = str(f, "policyId");
  await run(`/policies/${id}`, async () => { await s.sendRefund(id); return { to: `/policies/${id}`, ok: "Refund processed." }; });
}
export async function pay(f: FormData) {
  const id = str(f, "policyId");
  await canSee(id);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
  await run(`/policies/${id}`, async () => ({ to: await s.startPayment(id, origin) }));
}
/** Only for payments that were created without Stripe. */
export async function simulate(f: FormData) {
  const [p] = await query("select * from payments where id=$1", [str(f, "paymentId")]);
  if (!p || p.provider !== "simulated" || p.direction !== "payment") redirect("/");
  await canSee(p.policy_id);
  const good = str(f, "result") === "succeeded";
  await run(`/policies/${p.policy_id}`, async () => {
    if (p.status === "expired") throw new s.UserError("That checkout has expired. Start a new payment.");
    await s.settle(p.id, good ? "succeeded" : "failed", "sim_" + p.id.slice(4));
    if (!good) throw new s.UserError("The payment failed. Nothing was taken, and the amount is still due.");
    return { to: `/policies/${p.policy_id}`, ok: "Payment received." };
  });
}
/** Asks Stripe again and records the payment only if Stripe confirms it. */
export async function recordMissing(f: FormData) {
  await requireBroker();
  await run("/operations", async () => {
    const p = await s.syncSession(str(f, "paymentId"));
    if (p?.status !== "succeeded") throw new s.UserError("Stripe doesn't confirm that payment, so nothing was changed.");
    return { to: "/operations", ok: "Payment recorded." };
  });
}
export async function reset() {
  await requireBroker();
  await run("/broker", async () => { await s.resetDemo(); return { to: "/broker", ok: "Demo data is back to the start." }; });
}
export async function signOut() {
  if (await getSession()) (await (await import("next/headers")).cookies()).delete("poise");
  redirect("/");
}
