import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { Due, Payments, RefundNote, unpaid } from "@/components/policy-parts";
import { Statement } from "@/components/statement";
import { Go } from "@/components/ui";
import { pay } from "@/app/actions";
import type { Row } from "@/lib/db";
import { needPolicy } from "@/lib/load";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
/** The whole statement as one sum. */
function Sum({ ledger, balance }: { ledger: { amount: number; payment_id: string | null }[]; balance: number }) {
  const add = (f: (e: { amount: number; payment_id: string | null }) => boolean) => Math.abs(ledger.filter(f).reduce((n, e) => n + e.amount, 0));
  const credits = add((e) => !e.payment_id && e.amount < 0), back = add((e) => Boolean(e.payment_id) && e.amount > 0);
  const parts: [string, string, number][] = [["", "Charged", add((e) => !e.payment_id && e.amount > 0)], ...(credits ? [["−", "Credited", credits] as [string, string, number]] : []), ["−", "Paid", add((e) => Boolean(e.payment_id) && e.amount < 0)], ...(back ? [["+", "Refunded", back] as [string, string, number]] : [])];
  return <dl className="equation">{parts.map(([s, t, n]) => <div key={t}><dt>{t}</dt><dd>{s && <i>{s}</i>}{money(n)}</dd></div>)}<div className="total"><dt>{balance < 0 ? "Refund due" : "Balance due"}</dt><dd><i>=</i>{money(Math.abs(balance))}</dd></div></dl>;
}
const span = (x: Row) => `${niceDate(x.start_date)} to ${niceDate(x.cancelled_on ?? x.end_date)}`;
export default async function Billing({ searchParams }: { searchParams: Promise<{ policy?: string }> }) {
  const { me, v, others } = await needPolicy((await searchParams).policy), other = v.payments.filter((x) => x.status !== "succeeded");
  return <Portal me={me} at="/cover/billing"><Head title="Billing" sub={`Policy ${v.policy.number}`}><Due cents={v.balance} />{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={v.policy.id} /><Go>Pay</Go></form>}</Head>
    <Sum ledger={v.ledger} balance={v.balance} /><RefundNote cents={v.balance} /><section><h2>Statement</h2><Statement policy={{ start: v.policy.start_date, end: v.policy.end_date }} ledger={v.ledger} payments={v.payments} open={unpaid(v)} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section>{other.length > 0 && <section><h2>Other payment activity</h2><Payments list={other} /></section>}
    {others.length > 0 && <section><h2>Other policies</h2><ul className="links">{others.map((x) => <li key={x.id}><Link href={`/cover/billing?policy=${x.id}`}><span><b>{x.number}</b><small>{span(x)}{x.balance !== 0 && `, ${x.balance < 0 ? "refund" : "balance"} due ${money(Math.abs(x.balance))}`}</small></span><span aria-hidden="true">→</span></Link></li>)}</ul></section>}</Portal>;
}
