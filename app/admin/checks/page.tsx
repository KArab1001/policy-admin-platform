import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { basisOf, usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { checkChange, review } from "@/app/actions";
import { requireAdmin } from "@/lib/session";
import { changesToCheck, quotesToReview } from "@/lib/sales";
import { money, niceDate, plural } from "@/lib/pricing";
import { linesFor, totalFor } from "@/lib/quote";
export const dynamic = "force-dynamic";
export default async function Checks({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), [quotes, changes] = await Promise.all([quotesToReview(), changesToCheck()]);
  return <Portal me={me} at="/admin/checks" notice={await searchParams}><Head title={quotes.length + changes.length ? `${quotes.length + changes.length} waiting for you` : "Nothing to check"} sub="Only the cases a person needs to look at come here." />
    <section><h2>Quotes with a past claim</h2><p className="sub">These can't be bought until someone approves them.</p>{!quotes.length ? <p>None right now.</p> : <div className="cards">{quotes.map((q) => <article className="card" key={q.id}><div><h3 className="small"><Link href={`/admin/customers/${q.customer_id}`}>{q.business}</Link></h3><p className="big">{usd(totalFor(q.answers))}</p><p className="sub">{q.trade}{q.answers.covers?.includes("property") && (q.answers.sprinklers === "yes" ? ", has sprinklers" : ", no sprinklers")}</p></div>
      <ul className="rows">{linesFor(q.answers).map((l) => <li key={l.product}><span>{l.name}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></span><b>{usd(l.annual)}</b></li>)}</ul>
      <form action={review} className="acts left"><input type="hidden" name="quoteId" value={q.id} /><button className="btn" name="decision" value="approved">Approve</button><button className="btn line" name="decision" value="declined">Decline</button></form></article>)}</div>}</section>
    <section><h2>Start dates moved into the past</h2><p className="sub">The customer confirmed there were no losses. Check that the evidence makes sense.</p>{!changes.length ? <p>None right now.</p> : <ul className="rows">{changes.map((c) => <li key={c.id}><span><b><Link href={`/policies/${c.policy_id}`}>{c.business}</Link>: {c.title.toLowerCase()}</b><small>{niceDate(c.calc.oldFrom)} changed to {niceDate(c.calc.newFrom)}, {plural(c.calc.newDays - c.calc.oldDays, "day")} and {money(c.amount)} added. Shown by: {c.reason}. Changed by {c.actor}.</small></span><form action={checkChange}><input type="hidden" name="entryId" value={c.id} /><Go className="btn line">Looks right</Go></form></li>)}</ul>}</section></Portal>;
}
