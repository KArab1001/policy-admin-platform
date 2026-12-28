import { CoverTimeline } from "./cover-timeline";
import { plain } from "@/lib/explain";
import { money, niceDate } from "@/lib/pricing";
import type { getPolicy, Payment } from "@/lib/services";

export type Full = NonNullable<Awaited<ReturnType<typeof getPolicy>>>;
/** The lines nobody has settled yet are the reason for the balance. */
export function WhyDue({ v }: { v: Full }) {
  if (!v.balance) return null;
  const settled = new Set(v.links.filter((l) => v.payments.some((x) => x.id === l.payment_id && x.status === "succeeded")).map((l) => l.entry_id));
  const why = v.ledger.filter((l) => !l.payment_id && l.amount !== 0 && !settled.has(l.id));
  return <section className="why-due"><h2 className="small">{v.balance > 0 ? "Why there's money due" : "Why there's money to give back"}</h2><ul>{why.map((l) => <li key={l.id}><b>{l.title}.</b> {plain(l)}{l.reason && <small>Reason: {l.reason}</small>}</li>)}</ul></section>;
}
export const Timeline = ({ v, today }: { v: Full; today: string }) => <CoverTimeline policy={v.policy as any} covers={v.coverages as any} ledger={v.ledger} today={today} />;

const STATUS: Record<string, string> = { pending: "Pending", succeeded: "Successful", failed: "Failed", expired: "Not completed" };
export const Payments = ({ list }: { list: Payment[] }) => list.length === 0 ? <p className="sub">No payments yet.</p> : (
  <ul className="rows">{list.map((x) => <li key={x.id}><span><b>{x.direction === "refund" ? "Refund" : "Payment"} {money(x.amount)}</b><small>{niceDate(x.created_at)}, {x.provider === "stripe" ? "Stripe test mode" : "simulated"}</small></span><span className={`tag ${x.status}`}>{STATUS[x.status]}</span></li>)}</ul>);
export const History = ({ events }: { events: Full["events"] }) => <ul className="rows">{events.map((x) => <li key={x.seq}><span><b>{x.title}</b><small>{x.detail}</small></span><small className="when">{niceDate(x.created_at)}<br />{x.actor}</small></li>)}</ul>;
export function Due({ cents }: { cents: number }) {
  return <p className={`due ${cents > 0 ? "owes" : cents < 0 ? "back" : ""}`}><small>{cents > 0 ? "To pay" : cents < 0 ? "To give back" : "Nothing to pay"}</small>{cents !== 0 && <b>{money(Math.abs(cents))}</b>}</p>;
}
