import Link from "next/link";
import { Shell } from "@/components/shell";
import { Go } from "@/components/forms";
import { requireBroker } from "@/lib/session";
import { moneyCheck, workQueue } from "@/lib/operations";
import { money, niceDate } from "@/lib/pricing";
import { recordMissing } from "../actions";
export const dynamic = "force-dynamic";

export default async function Operations({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker();
  const [tasks, checks] = await Promise.all([workQueue(), moneyCheck()]);
  const wrong = checks.filter((c) => c.problem), withStripe = checks.filter((c) => c.checkedWith === "Stripe").length;
  return (
    <Shell me={me} notice={await searchParams}>
      <h1>Operations</h1>
      <section><h2>Needs attention</h2>
        {tasks.length === 0 ? <p className="sub">All clear. Nothing needs doing.</p> : <ul className="list tasks">{tasks.map((t, i) => (
          <li key={i}><Link href={`/policies/${t.policyId}`}><span><b>{t.title}</b><small>{t.business}</small></span><span>{t.detail}</span>{t.urgent ? <span className="tag failed">Do now</span> : <span className="tag">Watching</span>}</Link></li>
        ))}</ul>}
      </section>
      <section><h2>Money check</h2>
        <p className="sub">Every time this page opens, it compares our books with Stripe's records.</p>
        <p className={`note ${wrong.length ? "bad" : "ok"}`}>{checks.length === 0 ? "No payments to check yet." : wrong.length ? `${wrong.length} of ${checks.length} don't match.` : `All ${checks.length} match. ${withStripe} checked with Stripe, ${checks.length - withStripe} simulated and checked against our own records.`}</p>
        <ul className="plain">{[...wrong, ...checks.filter((c) => !c.problem)].map((c) => (
          <li key={c.payment.id}><span><b>{c.payment.direction === "refund" ? "Refund" : "Payment"} {money(c.payment.amount)}, {c.business}</b>
            <small>{c.problem ?? `${niceDate(c.payment.created_at)} · ${c.payment.status} · ${c.checkedWith}`}</small></span>
            {c.fixable ? <form action={recordMissing}><input type="hidden" name="paymentId" value={c.payment.id} /><Go>Record it</Go></form> : <span className={`tag ${c.problem ? "failed" : "succeeded"}`}>{c.problem ? "Mismatch" : "Matches"}</span>}</li>
        ))}</ul>
      </section>
    </Shell>
  );
}
