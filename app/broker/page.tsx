import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { usd } from "@/lib/pricing";
import { requireBroker } from "@/lib/session";
import { customers } from "@/lib/sales";
import { today } from "@/lib/services";
import { daysBetween, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Broker({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker(), u = me.user, own = u.role === "agent", money = u.role !== "assistant";
  const list = await customers({ brokerId: u.broker_id, agentId: own ? u.id : undefined }), t = today();
  const cut = (c: number) => Math.round((c * u.commission_bps) / 10000), active = list.flatMap((c) => c.active);
  const stopped = list.filter((c) => c.stage.label.startsWith("Stopped")), quoted = list.filter((c) => /quote|underwriting/.test(c.stage.label) && !c.stage.label.startsWith("No"));
  const renew = list.filter((c) => c.active.some((p: any) => daysBetween(t, p.end_date) <= 60)), todo = stopped.length + quoted.length;
  const Col = ({ title, items, text }: { title: string; items: any[]; text: (c: any) => string }) => <section><h3>{title} <span>{items.length}</span></h3>{items.map((c) => <Link key={c.id} href={`/broker/clients/${c.id}`}><b>{c.business}</b><small>{text(c)}</small></Link>)}{!items.length && <p className="sub">Nobody right now</p>}</section>;
  return <Portal me={me} at="/broker" notice={await searchParams}>
    <Head title={todo ? `${todo} client${todo === 1 ? "" : "s"} could buy today` : "No sales waiting"} sub={own ? "You're seeing the clients you look after." : `Everyone at ${u.broker}.`}><Link className="btn" href="/broker/new">Quote for a client</Link></Head>
    {money && active.length > 0 && <section className="book"><h2>Your book, by what each client pays</h2><div className="bookbar">{list.filter((c) => c.active.length).map((c, i) => { const pr = c.active.reduce((n: number, p: any) => n + p.premium, 0); return <Link key={c.id} href={`/broker/clients/${c.id}`} className={`shade${i % 4}`} style={{ flexGrow: pr }}><b>{c.business}</b><span>{usd(pr)}</span><small>{usd(cut(pr))} yours</small></Link>; })}</div></section>}
    <dl className="facts">{money && <><div><dt>Commission earned</dt><dd>{usd(cut(list.reduce((n, c) => n + c.collected, 0)))}</dd><small>{u.commission_bps / 100}% of what clients have paid</small></div>
      <div><dt>Commission waiting</dt><dd>{usd(cut(list.reduce((n, c) => n + c.waiting, 0)))}</dd><small>If every open quote is bought</small></div></>}
      <div><dt>Premium in force</dt><dd>{usd(active.reduce((n, p) => n + p.premium, 0))}</dd><small>What covered clients are billed</small></div><div><dt>Active policies</dt><dd>{active.length}</dd><small>{renew.length} {renew.length === 1 ? "renews" : "renew"} in the next 60 days</small></div></dl>
    <section><h2>Pipeline</h2><div className="pipe"><Col title="Stopped halfway" items={stopped} text={(c) => c.stage.label} /><Col title="Ready to buy" items={quoted} text={(c) => (c.waiting ? `${c.stage.label}, up to ${usd(c.waiting)}` : c.stage.label)} /><Col title="Renewing soon" items={renew} text={(c) => niceDate(c.active[0].end_date)} /></div></section>
    <section><h2>{own ? "Your clients" : "All clients"}</h2><Table cols={[["Business"], ["Looked after by"], ["Where they are"], ["Premium", "r"], ...(money ? [["Your cut", "r"] as [string, "r"]] : [])]} empty="No clients yet." rows={list.map((c) => { const pr = c.active.reduce((n: number, p: any) => n + p.premium, 0); return [<Link key="a" href={`/broker/clients/${c.id}`}>{c.business}</Link>, c.agent, c.stage.label, pr ? usd(pr) : "None yet", ...(money ? [pr ? usd(cut(pr)) : "None yet"] : [])]; })} /></section></Portal>;
}
