import { Table } from "./portal";
import { basisOf, money, niceDate, usd } from "@/lib/pricing";
import { today, type getPolicy, type Payment } from "@/lib/services";

export type Full = NonNullable<Awaited<ReturnType<typeof getPolicy>>>;
/** Charges with no payment against them yet, while there is a balance to pay. */
export function unpaid(v: Full): string[] {
  if (v.balance <= 0) return [];
  const settled = new Set(v.links.filter((l) => v.payments.some((x) => x.id === l.payment_id && x.status === "succeeded")).map((l) => l.entry_id));
  return v.ledger.filter((l) => !l.payment_id && l.amount > 0 && !settled.has(l.id)).map((l) => l.id);
}
export const RefundNote = ({ cents }: { cents: number }) => cents < 0 ? <p className="note plain"><b>{money(-cents)} refund pending review.</b> Approved refunds are sent to the original payment method and typically post within 5 to 10 business days.</p> : null;
const least = (a: string, b: string) => (a < b ? a : b);
/** Every coverage on the policy, with its dates and what it has been billed. Corrected and removed coverage says so. */
export function Coverages({ v }: { v: Full }) {
  const p = v.policy, last = p.cancelled_on ? least(p.cancelled_on, p.end_date) : p.end_date, t = today();
  return <Table empty="No coverage." cols={[["Coverage"], ["Limit or value"], ["Effective"], ["Expires"], ["Annual premium", "r"], ["Billed", "r"]]} rows={v.coverages.map((c) => {
    const mine = v.ledger.filter((l) => l.coverage_id === c.id), stop = least(c.ended_on ?? p.end_date, last), first = mine.find((l) => l.type === "charge")?.calc, replaced = v.coverages.some((x) => x.replaces === c.id);
    const from = first?.kind === "charge" ? first.from : c.effective_date;
    const note = c.ended_on && c.ended_on <= last ? (replaced ? `Limit changed ${niceDate(c.ended_on)}` : `Removed ${niceDate(c.ended_on)}`) : p.cancelled_on ? "Canceled" : t < c.effective_date ? "Not yet effective" : t >= stop ? "Expired" : "Active";
    return [<span key="n" className="named"><img src={`/sky/${c.product}.webp`} width={44} height={44} alt="" /><span>{c.name}<small className="under">{note}{from !== c.effective_date && `. Effective date corrected from ${niceDate(from)}`}</small></span></span>, <span key="v">{usd(c.insured_value)}<small className="under">{basisOf(c.product)}</small></span>, niceDate(c.effective_date), niceDate(stop > c.effective_date ? stop : c.effective_date), usd(c.annual), money(mine.reduce((n, l) => n + l.amount, 0))];
  })} />;
}

const STATUS: Record<string, string> = { pending: "Pending", succeeded: "Successful", failed: "Failed", expired: "Not completed" };
export const Payments = ({ list }: { list: Payment[] }) => list.length === 0 ? <p className="empty">No payments yet.</p> : (
  <Table empty="" cols={[["Type"], ["Date"], ["Processor"], ["Amount", "r"], ["Status"]]} rows={list.map((x) => [x.direction === "refund" ? "Refund" : "Payment", niceDate(x.created_at), x.provider === "stripe" ? "Stripe test mode" : "Simulated", money(x.amount), <span key="s" className={`tag ${x.status}`}>{STATUS[x.status]}</span>])} />);
/** What changed on the policy. Payments and refunds are in the statement, so they aren't listed twice. */
const CASH = ["Payment received", "Refund sent"];
export const History = ({ events }: { events: Full["events"] }) => <Table empty="No changes yet." cols={[["Change"], ["Detail", "detail"], ["User"], ["Date"]]} rows={events.filter((x) => !CASH.includes(x.title)).map((x) => [x.title, x.detail, x.actor, niceDate(x.created_at)])} />;
export function Due({ cents }: { cents: number }) {
  return <p className={`due ${cents > 0 ? "owes" : cents < 0 ? "back" : ""}`}><small>{cents > 0 ? "Balance due" : cents < 0 ? "Refund due" : "No balance due"}</small>{cents !== 0 && <b>{money(Math.abs(cents))}</b>}</p>;
}
