import Stripe from "stripe";
import { query } from "./db.ts";

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!/^(sk|rk)_test_/.test(key)) throw new Error("This demo only accepts Stripe test keys.");
  return (client ??= new Stripe(key));
}
export const stripeLive = () => Boolean(process.env.STRIPE_SECRET_KEY);
export const emailLive = () => Boolean(process.env.RESEND_API_KEY);

export async function log(e: { externalId?: string | null; provider: string; mode: "sandbox" | "simulated"; action: string; status: string; detail: string; policyId?: string | null }) {
  await query(
    `insert into integration_log (external_id, provider, mode, action, status, detail, policy_id, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (external_id) do nothing`,
    [e.externalId ?? null, e.provider, e.mode, e.action, e.status, e.detail, e.policyId ?? null, new Date().toISOString()],
  );
}

/** Sent after the money is saved. A failed email is logged and never undoes a transaction. */
export async function notify(policyId: string, subject: string, text: string) {
  try {
    if (!emailLive()) {
      await log({ provider: "resend", mode: "simulated", action: "email", status: "not sent", detail: subject, policyId });
      return;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Poise trial demo <onboarding@resend.dev>", to: [process.env.NOTIFY_EMAIL || "delivered@resend.dev"], subject, text: `${text}\n\nSent by an unofficial work trial demo. Not a real Corgi email or real insurance.` }),
      signal: AbortSignal.timeout(8000),
    });
    const body: any = await res.json().catch(() => ({}));
    await log({ externalId: body.id, provider: "resend", mode: "sandbox", action: "email", status: res.ok ? "accepted" : `error ${res.status}`, detail: res.ok ? subject : `${subject}: ${body.message ?? "no message"}`, policyId });
  } catch (e) {
    console.error("email failed", e);
    await log({ provider: "resend", mode: "sandbox", action: "email", status: "error", detail: subject, policyId }).catch(() => {});
  }
}
