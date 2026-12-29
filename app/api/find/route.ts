import { listPolicies, getPolicy, rated, today } from "@/lib/services";
import { canChange, getMe } from "@/lib/session";
import { customers } from "@/lib/sales";
import type { Item } from "@/lib/find";
export const dynamic = "force-dynamic";
/** The part of the command bar that depends on who is asking: a customer's own policy, or the clients this broker or member of staff can open. */
export async function GET() {
  const me = await getMe(), headers = { "Cache-Control": "private, no-store" };
  if (!me) return Response.json({ items: [] }, { status: 401, headers });
  if (me.role !== "holder") {
    const at = me.role === "broker" ? "/broker/clients/" : "/admin/customers/";
    const list = await customers(me.role === "broker" ? { brokerId: me.user.broker_id, agentId: me.user.role === "agent" ? me.user.id : undefined } : {});
    return Response.json({ items: list.slice(0, 500).flatMap((c): Item[] => [{ name: c.business, to: at + c.id, kind: me.role === "broker" ? "Client" : "Customer", more: `${c.owner} ${c.email} ${c.stage.label}` }, ...c.policies.map((p: any) => ({ name: p.number, to: `/policies/${p.id}`, kind: c.business, more: "policy" }))]) }, { headers });
  }
  const [p] = await listPolicies(me.customer.id), v = p && (await getPolicy(p.id));
  if (!v || !canChange(me)) return Response.json({ items: [] }, { headers });
  const live = v.policy.status === "active", to = `/policies/${p.id}`, items: Item[] = [
    { name: "Certificate of insurance", to: `${to}/certificate`, kind: "Document", more: "proof landlord lender client coi print" },
    ...(live ? [
      ...(v.coverages.some((c) => c.product === "auto" && !c.ended_on) ? [{ name: "Auto ID cards", to: `${to}/cards`, kind: "Document", more: "vehicle van truck car proof print" }] : []),
      { name: "Add coverage", to: `${to}/add`, kind: "Change", more: "new vehicle van truck cyber workers liability property insure" },
      { name: "Change limits", to: `${to}/change`, kind: "Change", more: "increase reduce remove raise lower value" },
      ...(v.policy.renews ? [] : [{ name: "Correct effective date", to: `${to}/start-date`, kind: "Change", more: "start wrong backdate" }]),
      { name: "Cancel policy", to: `${to}/cancel`, kind: "Change", more: "refund stop end close" }] : [])];
  const flight = live && today() < v.policy.end_date ? { policy: { start: v.policy.start_date, rated: rated(v.policy), end: v.policy.end_date, balance: v.balance }, covers: v.coverages.map((c) => ({ id: c.id, name: c.name, product: c.product, annual: c.annual, billed: c.billed, effective_date: c.effective_date, ended_on: c.ended_on })), cancel: `${to}/cancel` } : null;
  return Response.json({ items, flight }, { headers });
}
