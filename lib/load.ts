import { redirect } from "next/navigation";
import { getPolicy, listPolicies, syncPending } from "./services";
import { requireHolder } from "./session";

/** The customer's current policy, checked with Stripe first if a payment is still open. */
export async function myPolicy() {
  const me = await requireHolder();
  const [p] = await listPolicies(me.customer.id);
  let v = p ? await getPolicy(p.id) : null;
  if (v?.payments.some((x) => x.status === "pending")) { await syncPending(p.id); v = await getPolicy(p.id); }
  return { me, v };
}
export async function needPolicy() {
  const { me, v } = await myPolicy();
  if (!v) redirect("/cover/quotes");
  return { me, v };
}
