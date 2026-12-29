import { Table } from "./portal";
import { plain } from "@/lib/explain";
import { basisOf, money, niceDate, usd } from "@/lib/pricing";
import { today, type getPolicy, type Payment } from "@/lib/services";

export type Full = NonNullable<Awaited<ReturnType<typeof getPolicy>>>;
/** The lines nobody has settled yet are the reason for the balance. */
export function WhyDue({ v }: { v: Full }) {
  if (!v.balance) return null;
  const settled = new Set(v.links.filter((l) => v.payments.some((x) => x.id === l.payment_id && x.status === "succeeded")).map((l) => l.entry_id));
  const why = v.ledger.filter((l) => !l.payment_id && l.amount !== 0 && !settled.has(l.id));
  return <section className="why-due"><h2 className="small">{v.balance > 0 ? "What this balance is for" : "What this refund is for"}</h2><ul>{why.map((l) => <li key={l.id}><b>{l.title}.</b> {plain(l)}{l.reason && <small>Reason: {l.reason}</small>}</li>)}</ul></section>;
}
const least = (a: string, b: string) => (a < b ? a : b);
/** Every coverage on the policy, with its dates and what it has been billed. Corrected and removed coverage says so. */
export function Coverages({ v }: { v: Full }) {
  const p = v.policy, last = p.cancelled_on ? least(p.cancelled_on, p.end_date) : p.end_date, t = today();
  return <Table empty="No coverage." cols={[["Coverage"], ["Limit or value", "r"], ["Effective"], ["Expires"], ["Annual premium", "r"], ["Billed", "r"]]} rows={v.coverages.map((c) => {
    const mine = v.ledger.filter((l) => l.coverage_id === c.id), stop = least(c.ended_on ?? p.end_date, last), first = mine.find((l) => l.type === "charge")?.calc, replaced = v.coverages.some((x) => x.replaces === c.id);
    const from = first?.kind === "charge" ? first.from : c.effective_date;
    const note = c.ended_on && c.ended_on <= last ? (replaced ? `Limit changed ${niceDate(c.ended_on)}` : `Removed ${niceDate(c.ended_on)}`) : p.cancelled_on ? "Cancelled" : t < c.effective_date ? "Not yet effective" : t >= stop ? "Expired" : "Active";
    return [<span key="n">{c.name}<small className="under">{note}{from !== c.effective_date && `. Effective date corrected from ${niceDate(from)}`}</small></span>, <span key="v">{usd(c.insured_value)}<small className="under">{basisOf(c.product)}</small></span>, niceDate(c.effective_date), niceDate(stop > c.effective_date ? stop : c.effective_date), money(c.annual), money(mine.reduce((n, l) => n + l.amount, 0))];
  })} />;
}

const STATUS: Record<string, string> = { pending: "Pending", succeeded: "Successful", failed: "Failed", expired: "Not completed" };
export const Payments = ({ list }: { list: Payment[] }) => list.length === 0 ? <p className="sub">No payments yet.</p> : (
  <ul className="rows">{list.map((x) => <li key={x.id}><span><b>{x.direction === "refund" ? "Refund" : "Payment"} {money(x.amount)}</b><small>{niceDate(x.created_at)}, {x.provider === "stripe" ? "Stripe test mode" : "simulated"}</small></span><span className={`tag ${x.status}`}>{STATUS[x.status]}</span></li>)}</ul>);
export const History = ({ events }: { events: Full["events"] }) => <ul className="rows">{events.map((x) => <li key={x.seq}><span><b>{x.title}</b><small>{x.detail}</small></span><small className="when">{niceDate(x.created_at)}<br />{x.actor}</small></li>)}</ul>;
export function Due({ cents }: { cents: number }) {
  return <p className={`due ${cents > 0 ? "owes" : cents < 0 ? "back" : ""}`}><small>{cents > 0 ? "Balance due" : cents < 0 ? "Refund due" : "No balance due"}</small>{cents !== 0 && <b>{money(Math.abs(cents))}</b>}</p>;
}
