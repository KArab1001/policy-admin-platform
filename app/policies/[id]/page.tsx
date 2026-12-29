import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Coverages, Due, History, Payments, RefundNote, unpaid } from "@/components/policy-parts";
import { Statement } from "@/components/statement";
import { Term } from "@/components/term";
import { Go } from "@/components/ui";
import { refund, sendBill } from "@/app/actions";
import { canChange, canSee, book, home, requireMe, visiting } from "@/lib/session";
import { getPolicy, rated, syncPending, today } from "@/lib/services";
import { canRenew, renewalOf } from "@/lib/renew";
import { listClaims } from "@/lib/sales";
import { ClaimTrack } from "@/components/claim-track";
import { niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
/** The policy record for brokers and admin. Customers have their own pages under /cover. */
export default async function Policy({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const me = await requireMe(), id = (await params).id;
  let v = await getPolicy(id);
  if (!v || !canSee(me, { id: v.policy.customer_id, broker_id: v.policy.broker_id, agent_id: v.policy.agent_id })) redirect(home(me));
  if (me.role === "holder") redirect("/cover");
  if (v.payments.some((x) => x.status === "pending")) { await syncPending(id); v = (await getPolicy(id))!; }
  const p = v.policy, active = p.status === "active", waiting = v.payments.some((x) => x.direction === "refund" && x.status === "pending");
  const claims = await listClaims(id), next = await renewalOf(id), other = v.payments.filter((x) => x.status !== "succeeded");
  return <Portal me={me} at={book(me)} notice={await searchParams}>
    <Link className="up" href={me.role === "broker" ? `/broker/clients/${p.customer_id}` : `/admin/customers/${p.customer_id}`}>{p.business}</Link>
    <Head title={`Policy ${p.number}`} sub={`${p.owner}, ${active ? `${niceDate(p.start_date)} to ${niceDate(p.end_date)}` : `ended ${niceDate(p.cancelled_on ?? p.end_date)}`}`}><Due cents={v.balance} />
      {v.balance > 0 && canChange(me, "bill") && <form action={sendBill}><input type="hidden" name="policyId" value={id} /><Go>Email</Go></form>}
      {v.balance < 0 && me.role === "admin" && (canChange(me, "money") || visiting(me)) && <form action={refund}><input type="hidden" name="policyId" value={id} /><Go disabled={waiting}>{waiting ? "Processing" : "Refund"}</Go></form>}</Head>
    <RefundNote cents={v.balance} />
    {active && today() >= p.start_date && today() < p.end_date && <Term today={today()} policy={{ start: p.start_date, rated: rated(p), end: p.end_date, balance: v.balance }} covers={v.coverages.map((c) => ({ id: c.id, name: c.name, product: c.product, annual: c.annual, billed: c.billed, effective_date: c.effective_date, ended_on: c.ended_on }))} />}
    <section><h2>Coverage</h2><Coverages v={v} /></section>
    <section><h2>Manage policy</h2><ul className="links manage">{[...(active && canChange(me) ? [["add", "Add coverage", "Prorated to the end of the term"], ["change", "Change limits", "Increase, reduce or remove a coverage"], ["start-date", "Correct effective date", "If a coverage has the wrong start date"], ["cancel", "Cancel policy", next ? "The renewal is canceled too" : "Unearned premium is refunded"]].filter(([k]) => k !== "start-date" || !p.renews) : []), ...(canChange(me) && active && (next || canRenew(p)) ? [["renew", "Renewal", next ? `Renewed as ${next.number}` : `Expires ${niceDate(p.end_date)}`]] : []), ["certificate", "Certificate of insurance", "Issue to a landlord, lender or client"], ...(active && v.coverages.some((c) => c.product === "auto" && !c.ended_on) ? [["cards", "Auto ID cards", "Proof of insurance to keep in each covered vehicle"]] : [])].map(([to, t, d]) => <li key={to}><Link href={`/policies/${id}/${to}`}><span><b>{t}</b><small>{d}</small></span><span aria-hidden="true">→</span></Link></li>)}</ul></section>
    {claims.length > 0 && <section><h2>Claims</h2><ul className="claims">{claims.map((k) => <ClaimTrack key={k.id} k={visiting(me) ? { ...k, photos: [] } : k} />)}</ul></section>}
    <section><h2>Statement</h2><Statement policy={{ start: p.start_date, end: p.end_date }} ledger={v.ledger} payments={v.payments} open={unpaid(v)} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section>
    {other.length > 0 && <section><h2>Other payment activity</h2><Payments list={other} /></section>}
    <section><h2>History</h2><History events={v.events} /></section></Portal>;
}
