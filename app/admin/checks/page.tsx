import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { basisOf, usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { answer, checkChange, review } from "@/app/actions";
import { nextList } from "@/lib/prices";
import { openMessages } from "@/lib/desk";
import { requireAdmin, visiting } from "@/lib/session";
import { changesToCheck, quotesToReview } from "@/lib/sales";
import { money, niceDate, plural } from "@/lib/pricing";
import { quoteLines, quoteTotal } from "@/lib/quote";
export const dynamic = "force-dynamic";
export default async function Checks({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), [quotes, changes, mail, list] = await Promise.all([quotesToReview(), changesToCheck(), openMessages(), nextList()]), price = list?.status === "draft" ? list : null, n = quotes.length + changes.length + mail.length + (price ? 1 : 0);
  return <Portal me={me} at="/admin/checks" notice={await searchParams}><Head title={"Reviews"} sub="Referrals, backdated changes, rate changes and messages." />
    <section><h2>Prior claims referrals</h2><p className="sub">Held until an underwriter decides.</p><Table empty="No quotes referred." cols={[["Business"], ["Type"], ["Coverage"], ["Annual premium", "r"], ["Decision"]]} rows={quotes.map((q) => [<Link key="b" href={`/admin/customers/${q.customer_id}`}>{q.business}</Link>, <span key="t">{q.trade}{q.answers.covers?.includes("property") && <small className="under">{q.answers.sprinklers === "yes" ? "Has sprinklers" : "No sprinklers"}</small>}</span>,
      <span key="c">{quoteLines(q).map((l) => <span className="under" key={l.product}>{l.name}, {basisOf(l.product).toLowerCase()} {usd(l.insuredValue)}</span>)}</span>, usd(quoteTotal(q)),
      <form key="d" action={review} className="acts"><input type="hidden" name="quoteId" value={q.id} /><Go className="btn" name="decision" value="approved">Approve</Go><Go className="btn line" name="decision" value="declined">Decline</Go></form>])} /></section>
    <section><h2>Backdated effective dates</h2><p className="sub">The customer confirmed no known losses. Review the supporting document.</p><Table empty="No backdated changes." cols={[["Business"], ["Change", "detail"], ["Effective date"], ["Premium added", "r"], ["Document", "detail"], ["Changed by"], ["Decision"]]} rows={changes.map((c) => [<Link key="b" href={`/policies/${c.policy_id}`}>{c.business}</Link>, c.title, <span key="d">{niceDate(c.calc.newFrom)}<small className="under">Was {niceDate(c.calc.oldFrom)}, {plural(c.calc.newDays - c.calc.oldDays, "day")} later</small></span>, money(c.amount), c.reason, c.actor,
      <form key="a" action={checkChange}><input type="hidden" name="entryId" value={c.id} /><Go className="btn line">Accept</Go></form>])} /></section>
    {price && <section><h2>Rate change</h2><ul className="links"><li><Link href="/admin/products"><span><b>Rate list {price.version} is waiting for the owner</b><small>{price.made_by}: {price.reason}</small></span><span aria-hidden="true">→</span></Link></li></ul></section>}
    <section><h2>Messages</h2>{!mail.length ? <p className="empty">No open messages.</p> : <ul className="rows">{mail.map((m) => <li key={m.id}><span><b>{m.number}: {m.topic}</b><small>{visiting(me) ? "Hidden from visitors." : <>{m.body}<br /><a href={`mailto:${m.email}`}>{m.email}</a>, {niceDate(m.created_at)}</>}</small></span><form action={answer}><input type="hidden" name="messageId" value={m.id} /><Go className="btn line">Resolve</Go></form></li>)}</ul>}</section></Portal>;
}
