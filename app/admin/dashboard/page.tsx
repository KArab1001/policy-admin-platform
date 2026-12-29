import { Pick } from "@/components/pick";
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
    { n: t.claims, text: many(t.claims, "claim") + " to decide", why: "Awaiting a decision", to: "/admin/claims" },
    { n: t.checks, text: many(t.checks, "open review"), why: "Prior claims referrals and backdated changes", to: "/admin/checks" },
    { n: t.owing.n, text: `${usd(t.owing.amount)} balance due`, why: many(t.owing.n, "policy", "policies") + " with a balance", to: "/admin?show=owing" },
    { n: t.refunds.n, text: `${usd(t.refunds.amount)} to refund`, why: many(t.refunds.n, "policy", "policies") + " in credit", to: "/admin?show=refund" },
    { n: t.ending, text: many(t.ending, "policy", "policies") + " expiring soon", why: `In the next ${RENEW_SOON} days`, to: "/admin?show=ending" },
    { n: t.quotes.n, text: `${usd(t.quotes.amount)} quoted premium open`, why: many(t.quotes.n, "business", "businesses") + " with an open quote", to: "/admin?show=quoted" },
  ].filter((j) => j.n);
  return <Portal me={me} at="/admin/dashboard" notice={sp}>
    <Head title="Dashboard" sub={`${many(m.businesses, "insured business", "insured businesses")}, ${usd(m.premium)} premium in force`}><Pick name="period" label="Period" value={period} options={Object.entries(PERIODS)} /></Head>
    <section className="jobs"><h2>To do</h2>{jobs.length ? <ul className="links">{jobs.map((j) => <li key={j.text}><Link href={j.to}><span><b>{j.text}</b><small>{j.why}</small></span><span aria-hidden="true">→</span></Link></li>)}</ul> : <p className="empty">No open items.</p>}</section>
    <dl className="kpis">
      <div><dt>Net collected premium</dt><dd>{usd(m.now.kept)}</dd><small>After {usd(m.now.refunds)} of refunds. {usd(m.prior.kept)} in the {was} before.</small></div>
      <div><dt>New policies</dt><dd>{m.now.policies}</dd><small>{m.prior.policies} in the {was} before.</small></div>
      <div><dt>Quotes bound</dt><dd>{pct(m.sales.bought, m.sales.started)}</dd><small>{m.sales.bought} of {many(m.sales.started, "quote", "quotes")} started.</small></div>
      <div><dt>Loss ratio</dt><dd>{m.now.claimShare === null ? "None yet" : `${Math.round(m.now.claimShare * 100)}%`}</dd><small>{usd(m.now.claims)} estimated losses against {usd(m.now.earned)} earned premium.{m.now.open > 0 && ` ${usd(m.now.open)} of it isn't decided yet.`}{(m.now.claimShare ?? 0) > 1 && " Above 100% means losses exceed premium."}</small></div>
    </dl>
    <div className="two dash"><section className="chart"><h2>Premium in force</h2><p className="sub">Since {niceDate(m.from)}. Annual premium on active coverage.</p><Line points={m.line} name="Premium" /></section>
      <section><h2>Premium by coverage</h2><ul className="hbars">{m.byCover.map((c) => <li key={c.name} className={`t-${c.product}`}><span>{c.name}</span><b>{usd(c.annual)}</b><i style={{ width: `${(c.annual / most) * 100}%` }} /></li>)}</ul></section></div>
    <div className="two dash"><section className="chart"><h2>Payments received</h2><p className="sub">By {period === "12m" ? "month" : "week"}, before refunds.</p><Columns bars={m.money} name="Received" monthly={period === "12m"} /></section>
      <section><h2>Sales by source</h2><Table empty="No quotes started in this period." cols={[["Source"], ["Started", "r"], ["Bound", "r"], ["Rate", "r"]]} rows={m.sources.map((s) => [s.name, s.started, s.bought, pct(s.bought, s.started)])} /></section></div></Portal>;
}
