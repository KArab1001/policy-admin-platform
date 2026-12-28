import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { basisOf, usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { answer, checkChange, review } from "@/app/actions";
import { openMessages } from "@/lib/desk";
import { requireAdmin, visiting } from "@/lib/session";
import { changesToCheck, quotesToReview } from "@/lib/sales";
import { money, niceDate, plural } from "@/lib/pricing";
import { linesFor, totalFor } from "@/lib/quote";
export const dynamic = "force-dynamic";
export default async function Checks({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), [quotes, changes, mail] = await Promise.all([quotesToReview(), changesToCheck(), openMessages()]), n = quotes.length + changes.length + mail.length;
  return <Portal me={me} at="/admin/checks" notice={await searchParams}><Head title={n ? `${n} waiting for you` : "Nothing to check"} sub="Only the cases a person needs to look at come here." />
    <section><h2>Quotes with a past claim</h2><p className="sub">These can't be bought until someone approves them.</p>{!quotes.length ? <p>None right now.</p> : <div className="cards">{quotes.map((q) => <article className="card" key={q.id}><div><h3 className="small"><Link href={`/admin/customers/${q.customer_id}`}>{q.business}</Link></h3><p className="big">{usd(totalFor(q.answers))}</p><p className="sub">{q.trade}{q.answers.covers?.includes("property") && (q.answers.sprinklers === "yes" ? ", has sprinklers" : ", no sprinklers")}</p></div>
      <ul className="rows">{linesFor(q.answers).map((l) => <li key={l.product}><span>{l.name}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></span><b>{usd(l.annual)}</b></li>)}</ul>
      <form action={review} className="acts left"><input type="hidden" name="quoteId" value={q.id} /><Go className="btn" name="decision" value="approved">Approve</Go><Go className="btn line" name="decision" value="declined">Decline</Go></form></article>)}</div>}</section>
    <section><h2>Start dates moved into the past</h2><p className="sub">Customer confirmed no losses. Check the evidence.</p>{!changes.length ? <p>None right now.</p> : <ul className="rows">{changes.map((c) => <li key={c.id}><span><b><Link href={`/policies/${c.policy_id}`}>{c.business}</Link>: {c.title.toLowerCase()}</b><small>{niceDate(c.calc.oldFrom)} changed to {niceDate(c.calc.newFrom)}, {plural(c.calc.newDays - c.calc.oldDays, "day")} and {money(c.amount)} added. Shown by: {c.reason}. Changed by {c.actor}.</small></span><form action={checkChange}><input type="hidden" name="entryId" value={c.id} /><Go className="btn line">Looks right</Go></form></li>)}</ul>}</section>
    <section><h2>Messages</h2>{!mail.length ? <p>None right now.</p> : <ul className="rows">{mail.map((m) => <li key={m.id}><span><b>{m.number}: {m.topic}</b><small>{visiting(me) ? "Hidden from visitors." : <>{m.body}<br /><a href={`mailto:${m.email}`}>{m.email}</a>, {niceDate(m.created_at)}</>}</small></span><form action={answer}><input type="hidden" name="messageId" value={m.id} /><Go className="btn line">Mark as answered</Go></form></li>)}</ul>}</section></Portal>;
}
