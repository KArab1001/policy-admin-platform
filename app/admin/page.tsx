import { Pick } from "@/components/pick";
import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { reset } from "../actions";
import type { Row } from "@/lib/db";
import { endingSoon } from "@/lib/metrics";
import { tallies } from "@/lib/desk";
import { requireAdmin } from "@/lib/session";
import { customers, funnel, insured } from "@/lib/sales";
export const dynamic = "force-dynamic";
const SHOW: Record<string, [string, (c: Row) => boolean]> = {
  all: ["All statuses", () => true], owing: ["Balance due", (c) => c.policies.some((p: Row) => p.balance > 0)], refund: ["Refund due", (c) => c.policies.some((p: Row) => p.balance < 0)],
  ending: ["Expiring", (c) => c.policies.some((p: Row) => endingSoon(p))], quoted: ["Open quote", (c) => c.waiting > 0],
};
export default async function Admin({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, from = ["direct", "broker"].includes(sp.from) ? sp.from : "all";
  const [all, seen] = await Promise.all([customers(), tallies()]), find = typeof sp.find === "string" ? sp.find.trim().slice(0, 80) : "";
  const f = funnel(all), waiting = all.reduce((n, c) => n + c.waiting, 0), ready = all.filter((c) => c.waiting).length;
  const show = Object.hasOwn(SHOW, sp.show) ? (sp.show as string) : "all", shown = all.filter(SHOW[show][1]).filter((c) => from === "all" || (from === "broker") === Boolean(c.broker_id)).filter((c) => !find || `${c.business} ${c.owner} ${c.broker ?? ""} ${c.stage.label}`.toLowerCase().includes(find.toLowerCase()));
  const brokers = [...new Set(all.map((c) => c.broker).filter(Boolean))].map((b) => { const m = all.filter((c) => c.broker === b); return { b, n: m.length, won: m.filter((c) => c.policies.length).length, paid: m.reduce((t, c) => t + c.collected, 0) }; });
  return <Portal me={me} at="/admin" notice={sp}>
    <Head title="Customers" sub={`${insured(all)} insured, ${ready} with an open quote worth ${usd(waiting)}`} />
    <section><div className="bar"><Pick name="show" label="Status" value={show} options={Object.entries(SHOW).map(([k, [label]]) => [k, label])} keep={{ find, from }} /><Pick name="from" label="Source" value={from} options={[["all", "All sources"], ["direct", "Direct"], ["broker", "Broker"]]} keep={{ find, show }} />
      <form className="find" role="search"><input type="hidden" name="from" value={from} /><input type="hidden" name="show" value={show} /><input name="find" defaultValue={find} maxLength={80} aria-label="Find a customer" placeholder="Business, contact or status" /><button className="btn line">Find</button></form></div>
      <Table empty={find || show !== "all" ? "No customers match." : "No customers."} cols={[["Business"], ["Source"], ["Status"], ["Annual premium", "r"]]} rows={shown.map((c) => { const pr = c.active.reduce((n: number, p: any) => n + p.premium, 0); return [<Link key="a" href={`/admin/customers/${c.id}`}>{c.business}</Link>, c.broker ?? "Direct", c.stage.label, pr ? usd(pr) : c.waiting ? `${usd(c.waiting)} quoted` : c.policies.length ? "None" : "Not quoted"]; })} /></section>
    <section><h2>Brokers</h2><Table empty="No brokers yet." cols={[["Broker"], ["Clients", "r"], ["Bound", "r"], ["Collected premium", "r"], ["Commission, 10%", "r"]]} rows={brokers.map((x) => [x.b, x.n, x.won, usd(x.paid), usd(Math.round(x.paid / 10))])} /></section>
    <section><h2>Quote conversion</h2><div className="funnel">{f.steps.map((s) => <div key={s.name} className={s === f.worst ? "worst" : ""}><b>{s.saw}</b><em><i style={{ width: `${(s.saw / f.started) * 100}%` }} /></em><span>{s.name}<small>{s.stopped ? `${s.stopped} stopped here` : "None stopped here"}</small></span></div>)}
      <div className="won"><b>{f.bought}</b><em><i style={{ width: `${(f.bought / f.started) * 100}%` }} /></em><span>Bound<small>{Math.round((f.bought / f.started) * 100)}% of starts</small></span></div></div>
    <details className="numbers"><summary>Traffic</summary><dl className="counts">{[["Homepage opened", seen.home], ["Quote: business", seen.start], ["Quote: coverage", seen.q2], ["Quote: limits", seen.q3], ["Quote: term", seen.q4], ["Quote shown", seen.priced], ["Quote saved", seen.started]].map(([t, n]) => <div key={t as string}><dt>{t}</dt><dd>{n ?? 0}</dd></div>)}</dl><p className="fine">Last 28 days. These count page views, not people. Sample customers aren't in it.</p></details></section>
    <form action={reset} className="reset"><Go className="link">Reset</Go><small>Deletes all customers, quotes and policies, then restores the sample data and rates.</small></form></Portal>;
}
