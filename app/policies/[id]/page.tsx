import { notFound, redirect } from "next/navigation";
import { Balance, Shell } from "@/components/shell";
import { AddCover, Cancel, Go, Rewind } from "@/components/forms";
import { CoverTimeline } from "@/components/cover-timeline";
import { plain } from "@/lib/explain";
import { Statement } from "@/components/statement";
import { pay, refund } from "@/app/actions";
import { requireAny } from "@/lib/session";
import { getPolicy, syncPending, today } from "@/lib/services";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { pending: "Pending", succeeded: "Successful", failed: "Failed", expired: "Not completed" };

export default async function Policy({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const me = await requireAny();
  const id = (await params).id;
  let v = await getPolicy(id);
  if (!v) notFound();
  if (me.role === "holder" && v.policy.customer_id !== me.customerId) redirect("/studio");
  if (v.payments.some((x) => x.status === "pending")) { await syncPending(id); v = (await getPolicy(id))!; }
  const { policy: p, coverages, ledger, payments, links, events, balance } = v;
  const broker = me.role === "broker", active = p.status === "active", t = today();
  const pol = { id: p.id, start: p.start_date, end: p.end_date, balance };
  const covers = coverages.map((c) => ({ id: c.id, name: c.name, product: c.product, annual: c.annual, billed: c.billed, effective_date: c.effective_date }));
  const movable = covers.filter((c) => c.product !== "studio");
  const refundWaiting = payments.some((x) => x.direction === "refund" && x.status === "pending");
  const first = p.owner.split(" ")[0];
  const headline = !active ? (p.cancelled_on <= t ? "Your cover has ended" : `${first}, your cover ends ${niceDate(p.cancelled_on)}`)
    : t < p.start_date ? `${first}, your cover starts ${niceDate(p.start_date)}` : t >= p.end_date ? "Your cover has ended" : `${first}, you're covered`;
  // The lines nobody has settled yet are the reason for the balance.
  const settled = new Set(links.filter((l) => payments.some((x) => x.id === l.payment_id && x.status === "succeeded")).map((l) => l.entry_id));
  const why = balance === 0 ? [] : ledger.filter((l) => !l.payment_id && l.amount !== 0 && !settled.has(l.id));
  return (
    <Shell me={me} name={p.business} notice={await searchParams}>
      <div className="head">
        <div>
          <h1>{broker ? p.business : headline}</h1>
          <p className="sub">{broker ? `${p.owner} · ` : ""}Policy {p.number} · {active ? `${niceDate(p.start_date)} to ${niceDate(p.end_date)}` : `Cancelled, cover ends ${niceDate(p.cancelled_on)}`}</p>
        </div>
        <div className="owe">
          <Balance cents={balance} big />
          {balance > 0 && !broker && <form action={pay}><input type="hidden" name="policyId" value={p.id} /><Go>Pay {money(balance)}</Go></form>}
          {balance < 0 && broker && <form action={refund}><input type="hidden" name="policyId" value={p.id} /><Go disabled={refundWaiting}>{refundWaiting ? "Refund pending" : "Send refund"}</Go></form>}
          {balance < 0 && !broker && <small>Your broker is processing this.</small>}
        </div>
      </div>

      {why.length > 0 && <section className="why-due"><h2>{balance > 0 ? "Why there's money due" : "Why there's a refund due"}</h2>
        <ul>{why.map((l) => <li key={l.id}><b>{l.title}</b> {plain(l)}{l.reason && <small>Reason: {l.reason}</small>}</li>)}</ul></section>}

      <section><h2>{active ? "What's covered, and when" : "What was covered, and when"}</h2>
        <CoverTimeline policy={p as any} covers={coverages as any} ledger={ledger} today={t} /></section>


      {broker && active && movable.length > 0 && <section className="card"><h2>Rewind</h2><p className="sub">Wrong start date? Move it and see the money change before you save.</p><Rewind key={movable.map((c) => c.effective_date).join()} policy={pol} covers={movable} /></section>}
      {broker && active && <section className="two">
        <details className="card"><summary>Add cover</summary><AddCover policy={pol} today={t} /></details>
        <details className="card"><summary>Cancel policy</summary><Cancel policy={pol} covers={covers} today={t} /></details>
      </section>}

      <section><h2>Statement</h2><p className="sub">Tap any line for its receipt. Lines are never edited or removed.</p>
        <Statement ledger={ledger} payments={payments} links={links as any} /></section>

      <section className="two">
        <div><h2>Payments</h2>{payments.length === 0 ? <p className="sub">No payments yet.</p> : <ul className="plain">{payments.map((x) => (
          <li key={x.id}><span><b>{x.direction === "refund" ? "Refund" : "Payment"} {money(x.amount)}</b><small>{niceDate(x.created_at)} · {x.provider === "stripe" ? "Stripe test mode" : "Simulated"}</small></span><span className={`tag ${x.status}`}>{STATUS[x.status]}</span></li>
        ))}</ul>}</div>
        <div><h2>History</h2><ul className="plain">{events.map((x) => <li key={x.seq}><span><b>{x.title}</b><small>{x.detail}</small></span><time>{niceDate(x.created_at)}</time></li>)}</ul></div>
      </section>
    </Shell>
  );
}
