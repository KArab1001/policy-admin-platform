import { Pick } from "@/components/pick";
import { Book } from "@/components/term";
import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { daysBetween, niceDate, usd } from "@/lib/pricing";
import { canChange, requireBroker } from "@/lib/session";
import { brokerTodo, customers } from "@/lib/sales";
import { RENEW_DAYS } from "@/lib/renew";
import { today } from "@/lib/services";
import type { Row } from "@/lib/db";
export const dynamic = "force-dynamic";
/** The broker's book, client by client. Commission has its own page. */
export default async function Broker({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker(), u = me.user, own = u.role === "agent", sp = await searchParams, t = today();
  const list = await customers({ brokerId: u.broker_id, agentId: own ? u.id : undefined }), find = typeof sp.find === "string" ? sp.find.trim().slice(0, 80) : "";
  const soon = (c: Row) => c.active.some((p: Row) => !p.renewed && daysBetween(t, p.end_date) <= RENEW_DAYS);
  const todo = brokerTodo(list, t, canChange(me));
  const book = list.flatMap((c) => c.active.map((p: Row) => ({ id: c.id as string, name: c.business as string, on: p.end_date as string, premium: p.premium as number })));
  const KINDS: Record<string, [string, (c: Row) => boolean]> = {
    all: ["All", () => true], quoted: ["Quoted", (c) => c.waiting > 0], incomplete: ["Incomplete", (c) => c.stage.label.startsWith("Incomplete")], review: ["Underwriting", (c) => c.stage.label === "In underwriting"], active: ["Active", (c) => c.active.length > 0], renewing: ["Renewing", soon],
  };
  const kind = Object.hasOwn(KINDS, sp.show) ? (sp.show as string) : "all", shown = list.filter(KINDS[kind][1]).filter((c) => !find || `${c.business} ${c.owner} ${c.email}`.toLowerCase().includes(find.toLowerCase()));
  return <Portal me={me} at="/broker" notice={sp}>
    <Head title="Clients" sub={own ? `${u.broker}, assigned to you` : u.broker}><Link className="btn line" href="/broker/invite">Invite</Link><Link className="btn" href="/broker/new">Add</Link></Head>
    {kind === "all" && !find && (todo.length > 0 || book.length > 0) && <div className="stage">{todo.length > 0 && <section className="jobs"><h2>To do</h2><ul className="links">{todo.map((x) => <li key={x.to + x.why}><Link href={x.to}><span><b>{x.what}</b><small>{x.why}</small></span><span aria-hidden="true">→</span></Link></li>)}</ul></section>}{book.length > 0 && <Book clients={book} today={t} open={RENEW_DAYS} />}</div>}
    <section><div className="bar"><Pick name="show" label="Status" value={kind} options={Object.entries(KINDS).map(([k, [label, test]]) => [k, `${label} (${list.filter(test).length})`])} keep={{ find }} />
      <form className="find" role="search"><input type="hidden" name="show" value={kind} /><input name="find" defaultValue={find} maxLength={80} aria-label="Find a client" placeholder="Name or email" /><button className="btn line">Find</button></form></div>
      <Table empty={find ? "No clients match." : "No clients here."} cols={[["Client"], ["Contact"], ...(own ? [] : [["Agent"] as [string]]), ["Status"], ["Renewal"], ["Annual premium", "r"]]} rows={shown.map((c) => {
        const pr = c.active.reduce((n: number, p: Row) => n + p.premium, 0);
        return [<Link key="a" href={`/broker/clients/${c.id}`}>{c.business}</Link>, c.owner, ...(own ? [] : [c.agent]), c.stage.label, c.active.length ? <span key="r">{niceDate(c.active[0].end_date)}{soon(c) && <small className="under">In {daysBetween(t, c.active[0].end_date)} days</small>}</span> : "–", pr ? usd(pr) : c.waiting ? <span key="p">{usd(c.waiting)}<small className="under">Quoted</small></span> : "–"]; })} /></section></Portal>;
}
