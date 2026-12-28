import Link from "next/link";
import { Columns, Line } from "@/components/charts";
import { Head, Portal, Table } from "@/components/portal";
import { PERIODS, RENEW_SOON, dashboard, isPeriod, type Period } from "@/lib/metrics";
import { niceDate, usd as exact } from "@/lib/pricing";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
/** Whole dollars. The cents are on each statement. */
const usd = (c: number) => exact(Math.round(c / 100) * 100);
const many = (n: number, one: string, more = one + "s") => `${n} ${n === 1 ? one : more}`;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "None yet");
export default async function Dashboard({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, period: Period = isPeriod(sp.period) ? sp.period : "12m", m = await dashboard(period), t = m.todo;
  const most = Math.max(...m.byCover.map((c) => c.annual), 1), was = PERIODS[period].replace("Last ", "");
  const jobs = [
    { n: t.claims, text: many(t.claims, "claim") + " to decide", why: "Customers are waiting to hear", to: "/admin/claims" },
    { n: t.checks, text: many(t.checks, "thing") + " to check", why: "Risky quotes and backdated changes", to: "/admin/checks" },
    { n: t.owing.n, text: `${usd(t.owing.amount)} owed to us`, why: many(t.owing.n, "policy", "policies") + " with a balance", to: "/admin" },
    { n: t.refunds.n, text: `${usd(t.refunds.amount)} to refund`, why: many(t.refunds.n, "policy", "policies") + " in credit", to: "/admin" },
    { n: t.ending, text: many(t.ending, "policy", "policies") + " ending soon", why: `In the next ${RENEW_SOON} days`, to: "/admin" },
    { n: t.quotes.n, text: `${usd(t.quotes.amount)} a year not bought yet`, why: many(t.quotes.n, "business", "businesses") + " with a price", to: "/admin" },
  ].filter((j) => j.n);
  return <Portal me={me} at="/admin/dashboard" notice={sp}>
    <Head title={`We cover ${many(m.businesses, "business", "businesses")} for ${usd(m.premium)} a year`} sub="That's today, counting only cover that is running." />
    <div className="two dash"><section><h2>Needs doing</h2>{jobs.length ? <ul className="rows">{jobs.map((j) => <li key={j.text}><span><Link href={j.to}><b>{j.text}</b></Link><small>{j.why}</small></span></li>)}</ul> : <p className="sub">Nothing is waiting.</p>}</section>
      <section><h2>What we cover, by yearly price</h2><ul className="hbars">{m.byCover.map((c) => <li key={c.name} className={`t-${c.product}`}><span>{c.name}</span><b>{usd(c.annual)}</b><i style={{ width: `${(c.annual / most) * 100}%` }} /></li>)}</ul></section></div>
    <div className="bar period"><h2>How it&apos;s going</h2><nav aria-label="Period" className="seg">{Object.entries(PERIODS).map(([k, label]) => <Link key={k} href={`/admin/dashboard?period=${k}`} scroll={false} aria-current={k === period ? "true" : undefined}>{label}</Link>)}</nav></div>
    <dl className="kpis">
      <div><dt>Money kept</dt><dd>{usd(m.now.kept)}</dd><small>After {usd(m.now.refunds)} of refunds. {usd(m.prior.kept)} in the {was} before.</small></div>
      <div><dt>New policies</dt><dd>{m.now.policies}</dd><small>{m.prior.policies} in the {was} before.</small></div>
      <div><dt>Quotes sold</dt><dd>{pct(m.sales.bought, m.sales.started)}</dd><small>{m.sales.bought} of {many(m.sales.started, "business", "businesses")} that started a quote.</small></div>
      <div><dt>Claims against premium</dt><dd>{m.now.claimShare === null ? "None yet" : `${Math.round(m.now.claimShare * 100)}%`}</dd><small>{usd(m.now.claims)} of estimated claims, {usd(m.now.earned)} of premium for days covered.</small></div>
    </dl>
    <section className="chart"><h2>Yearly price of all running cover</h2><p className="sub">Since {niceDate(m.from)}. It goes up when cover starts and down when it ends.</p><Line points={m.line} name="Yearly price" /></section>
    <div className="two dash"><section className="chart"><h2>Payments received</h2><p className="sub">By {period === "12m" ? "month" : "week"}, before refunds.</p><Columns bars={m.money} name="Received" monthly={period === "12m"} /></section>
      <section><h2>Where sales come from</h2><Table empty="Nobody started a quote in this period." cols={[["Source"], ["Started", "r"], ["Bought", "r"], ["Rate", "r"]]} rows={m.sources.map((s) => [s.name, s.started, s.bought, pct(s.bought, s.started)])} /></section></div></Portal>;
}
