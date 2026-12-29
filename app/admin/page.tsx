import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { reset } from "../actions";
import { tallies } from "@/lib/desk";
import { requireAdmin } from "@/lib/session";
import { changesToCheck, customers, funnel, quotesToReview } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Admin({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, from = ["direct", "broker"].includes(sp.from) ? sp.from : "all";
  const [all, changes, reviews, seen] = await Promise.all([customers(), changesToCheck(), quotesToReview(), tallies()]);
  const f = funnel(all), waiting = all.reduce((n, c) => n + c.waiting, 0), ready = all.filter((c) => c.waiting).length, checks = changes.length + reviews.length;
  const shown = all.filter((c) => from === "all" || (from === "broker") === Boolean(c.broker_id));
  const brokers = [...new Set(all.map((c) => c.broker).filter(Boolean))].map((b) => { const m = all.filter((c) => c.broker === b); return { b, n: m.length, won: m.filter((c) => c.policies.length).length, paid: m.reduce((t, c) => t + c.collected, 0) }; });
  return <Portal me={me} at="/admin" notice={sp}>
    <Head title="Customers" sub={`${f.started} businesses started a quote and ${f.bought} bought. Most drop off at ${f.worst.name.toLowerCase()}. ${usd(waiting)} annual premium is quoted and open across ${ready}.`}>{checks > 0 && <Link className="btn" href="/admin/checks">Reviews</Link>}</Head>
    <section aria-label="Where sales stop" className="funnel">{f.steps.map((s) => <div key={s.name} className={s === f.worst ? "worst" : ""}><b>{s.saw}</b><i style={{ height: `${Math.max(6, (s.saw / f.started) * 150)}px` }} /><span>{s.name}<small>{s.stopped ? `${s.stopped} stopped here` : "Nobody stopped"}</small></span></div>)}
      <div className="won"><b>{f.bought}</b><i style={{ height: `${Math.max(6, (f.bought / f.started) * 150)}px` }} /><span>Bought<small>{Math.round((f.bought / f.started) * 100)}% of starts</small></span></div></section>
    <section><h2>Quote funnel, page views</h2><dl className="counts">{[["Homepage opened", seen.home], ["Quote: business", seen.start], ["Quote: coverage", seen.q2], ["Quote: limits", seen.q3], ["Quote: term", seen.q4], ["Quote shown", seen.priced], ["Quote saved", seen.started]].map(([t, n]) => <div key={t as string}><dt>{t}</dt><dd>{n ?? 0}</dd></div>)}</dl><p className="fine">Last 28 days. These count page views, not people. Sample customers aren't in it.</p></section>
    <section><div className="bar"><h2>Customers</h2><nav aria-label="Source" className="seg">{[["all", "All"], ["direct", "Direct"], ["broker", "Broker"]].map(([k, t]) => <Link key={k} href={`/admin?from=${k}`} scroll={false} aria-current={from === k ? "true" : undefined}>{t}</Link>)}</nav></div>
      <Table empty="No customers." cols={[["Business"], ["Source"], ["Status"], ["Annual premium", "r"]]} rows={shown.map((c) => { const pr = c.active.reduce((n: number, p: any) => n + p.premium, 0); return [<Link key="a" href={`/admin/customers/${c.id}`}>{c.business}</Link>, c.broker ?? "Direct", c.stage.label, pr ? usd(pr) : c.waiting ? `${usd(c.waiting)} quoted` : "Not quoted"]; })} /></section>
    <section><h2>Brokers</h2><Table empty="No brokers yet." cols={[["Broker"], ["Clients", "r"], ["Bought", "r"], ["Collected premium", "r"], ["Commission, 10%", "r"]]} rows={brokers.map((x) => [x.b, x.n, x.won, usd(x.paid), usd(Math.round(x.paid / 10))])} /></section>
    <form action={reset} className="reset"><Go className="link">Reset the sample data</Go><small>Deletes every customer, quote and policy, then brings back the samples and the first prices.</small></form></Portal>;
}
