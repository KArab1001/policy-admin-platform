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
  const ready = list.filter((c) => c.ready), rest = list.filter((c) => !c.ready);
  const stopped = rest.filter((c) => /^(Incomplete|Quoted)/.test(c.stage.label)), checking = rest.filter((c) => c.stage.label === "In underwriting");
  const renew = list.filter((c) => c.active.some((p: any) => daysBetween(t, p.end_date) <= 60));
  const Col = ({ title, items, text }: { title: string; items: any[]; text: (c: any) => string }) => <section><h3>{title} <span>{items.length}</span></h3>{items.map((c) => <Link key={c.id} href={`/broker/clients/${c.id}`}><b>{c.business}</b><small>{text(c)}</small></Link>)}{!items.length && <p className="sub">None</p>}</section>;
  return <Portal me={me} at="/broker" notice={await searchParams}>
    <Head title="Clients" sub={own ? `${u.broker}, assigned to you` : u.broker}><Link className="btn" href="/broker/new">New</Link></Head>
    <dl className="facts">{money && <><div><dt>Commission earned</dt><dd>{usd(cut(list.reduce((n, c) => n + c.collected, 0)))}</dd><small>{u.commission_bps / 100}% of collected premium</small></div>
      <div><dt>Pending commission</dt><dd>{usd(cut(list.reduce((n, c) => n + c.waiting, 0)))}</dd><small>If all open quotes bind</small></div></>}
      <div><dt>Premium in force</dt><dd>{usd(active.reduce((n, p) => n + p.premium, 0))}</dd><small>Billed on active policies</small></div><div><dt>Active policies</dt><dd>{active.length}</dd><small>{renew.length} {renew.length === 1 ? "renews" : "renew"} within 60 days</small></div></dl>
    <section><h2>Pipeline</h2><div className="pipe"><Col title="Incomplete" items={stopped} text={(c) => (c.stage.label.startsWith("Has") ? "Quote expired" : c.stage.label)} /><Col title="In underwriting" items={checking} text={() => "Referred for a prior claim"} /><Col title="Ready to issue" items={ready} text={(c) => `${usd(c.ready)} annual premium`} /><Col title="Renewing" items={renew} text={(c) => niceDate(c.active[0].end_date)} /></div></section>
    <section><h2>{own ? "Assigned clients" : "All clients"}</h2><Table cols={[["Business"], ["Agent"], ["Status"], ["Premium", "r"], ...(money ? [["Commission", "r"] as [string, "r"]] : [])]} empty="No clients yet." rows={list.map((c) => { const pr = c.active.reduce((n: number, p: any) => n + p.premium, 0); return [<Link key="a" href={`/broker/clients/${c.id}`}>{c.business}</Link>, c.agent, c.stage.label, pr ? usd(pr) : "None yet", ...(money ? [pr ? usd(cut(pr)) : "None yet"] : [])]; })} /></section></Portal>;
}
