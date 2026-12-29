import { redirect } from "next/navigation";
import { getPolicy, listPolicies, syncPending } from "./services";
import { requireHolder } from "./session";

/** The customer's current policy, or an earlier one of theirs by id, checked with Stripe first if a payment is still open. */
export async function myPolicy(id?: unknown) {
  const me = await requireHolder(), all = await listPolicies(me.customer.id);
  // An earlier policy opens only if it is this customer's own.
  const p = all.find((x) => x.id === id) ?? all[0];
  let v = p ? await getPolicy(p.id) : null;
  if (v?.payments.some((x) => x.status === "pending")) { await syncPending(p.id); v = await getPolicy(p.id); }
  return { me, v, others: all.filter((x) => x.id !== p?.id), current: p === all[0] };
}
export async function needPolicy(id?: unknown) {
  const { me, v, others, current } = await myPolicy(id);
  if (!v) redirect("/cover/quotes");
  return { me, v, others, current };
}
