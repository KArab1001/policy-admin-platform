import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Due, History, Payments, Timeline, WhyDue } from "@/components/policy-parts";
import { Statement } from "@/components/statement";
import { Go } from "@/components/ui";
import { refund, sendBill } from "@/app/actions";
import { canChange, canSee, home, requireMe, visiting } from "@/lib/session";
import { getPolicy, syncPending, today } from "@/lib/services";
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
  const claims = await listClaims(id);
  return <Portal me={me} at={home(me)} notice={await searchParams}>
    <Link className="up" href={me.role === "broker" ? `/broker/clients/${p.customer_id}` : `/admin/customers/${p.customer_id}`}>{p.business}</Link>
    <Head title={`Policy ${p.number}`} sub={`${p.owner}, ${active ? `${niceDate(p.start_date)} to ${niceDate(p.end_date)}` : `ended ${niceDate(p.cancelled_on ?? p.end_date)}`}`}><Due cents={v.balance} />
      {v.balance > 0 && canChange(me, "bill") && <form action={sendBill}><input type="hidden" name="policyId" value={id} /><Go>Email a payment link</Go></form>}
      {v.balance < 0 && me.role === "admin" && (canChange(me, "money") || visiting(me)) && <form action={refund}><input type="hidden" name="policyId" value={id} /><Go disabled={waiting}>{waiting ? "Refund on its way" : "Send refund"}</Go></form>}</Head>
    <WhyDue v={v} />
    <section><h2>What's covered, and when</h2><Timeline v={v} today={today()} /></section>
    {active && canChange(me) && <div className="acts left"><Link className="btn" href={`/policies/${id}/start-date`}>Correct a start date</Link><Link className="btn line" href={`/policies/${id}/change`}>Change or remove cover</Link><Link className="btn line" href={`/policies/${id}/add`}>Add cover</Link><Link className="btn line" href={`/policies/${id}/cancel`}>Cancel</Link><Link className="btn line" href={`/policies/${id}/certificate`}>Certificate</Link>{v.coverages.some((c) => c.product === "auto") && <Link className="btn line" href={`/policies/${id}/cards`}>Vehicle cards</Link>}</div>}
    {claims.length > 0 && <section><h2>Claims</h2><ul className="claims">{claims.map((k) => <ClaimTrack key={k.id} k={k} />)}</ul></section>}
    <section><h2>Statement</h2><p className="sub">Tap any line to see why it was charged.</p><Statement policy={{ start: p.start_date, end: p.end_date }} ledger={v.ledger} payments={v.payments} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section>
    <div className="two"><section><h2>Payments</h2><Payments list={v.payments} /></section><section><h2>History</h2><History events={v.events} /></section></div></Portal>;
}
