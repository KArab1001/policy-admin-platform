import { log, stripe } from "@/lib/integrations";
import { settle } from "@/lib/services";
import { query } from "@/lib/db";

export async function POST(req: Request) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return new Response("Stripe is not configured", { status: 503 });
  let event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }
  const o = event.data.object as any;
  const paymentId: string | undefined = o.metadata?.payment_id;
  const known = paymentId ? (await query("select policy_id from payments where id=$1", [paymentId]))[0] : null;
  if (!known) return Response.json({ ignored: true });
  let changed = false;
  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && o.payment_status === "paid") changed = await settle(paymentId!, "succeeded", o.payment_intent);
  else if (event.type === "checkout.session.expired") changed = await settle(paymentId!, "expired");
  else if (event.type === "checkout.session.async_payment_failed") changed = await settle(paymentId!, "failed");
  else if (event.type === "payment_intent.payment_failed") changed = await settle(paymentId!, "failed", o.id);
  else if (event.type === "refund.updated" && o.status === "succeeded") changed = await settle(paymentId!, "succeeded", o.id);
  else if (event.type === "refund.failed") changed = await settle(paymentId!, "failed", o.id);
  // settle() is safe to repeat, so it runs before the event is marked as seen.
  await log({ externalId: event.id, provider: "stripe", mode: "sandbox", action: `webhook ${event.type}`, status: changed ? "applied" : "no change", detail: o.id, policyId: known.policy_id });
  return Response.json({ received: true });
}
