import { redirect } from "next/navigation";
import { getPolicy, rated } from "./services";
import { refusal } from "./staff";
import { canChange, canSee, home, requireMe } from "./session";
/** Everything a change page needs, for whoever is allowed to make it. */
export async function changePage(id: string) {
  const me = await requireMe(), v = await getPolicy(id);
  if (!v || !canSee(me, { id: v.policy.customer_id, broker_id: v.policy.broker_id, agent_id: v.policy.agent_id }) ) redirect(home(me));
  if (!canChange(me)) redirect(me.role === "admin" ? `/policies/${id}?error=${encodeURIComponent(refusal(me.staff))}` : home(me));
  const back = me.role === "holder" ? "/cover" : `/policies/${id}`;
  if (v.policy.status !== "active") redirect(back);
  const p = v.policy;
  return { me, v, back, policy: { id, start: p.start_date, rated: rated(p), end: p.end_date, balance: v.balance }, covers: v.coverages.map((c) => ({ id: c.id, name: c.name, product: c.product, annual: c.annual, billed: c.billed, effective_date: c.effective_date, ended_on: c.ended_on, replaces: c.replaces, insured_value: c.insured_value, rate_bps: c.rate_bps })), paid: -v.ledger.filter((l) => l.payment_id).reduce((n, l) => n + l.amount, 0) };
}
