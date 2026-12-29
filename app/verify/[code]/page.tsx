import { Brand } from "@/components/brand";
import Link from "next/link";
import { readCode } from "@/lib/share";
import { getPolicy, today } from "@/lib/services";
import { basisOf, money, usd, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export const metadata = { title: "Certificate check: Corgi (unofficial trial demo)", referrer: "no-referrer" };
/** Public on purpose: it shows only what a printed certificate shows, read fresh from the policy each time. */
export default async function Verify({ params }: { params: Promise<{ code: string }> }) {
  const c = readCode(decodeURIComponent((await params).code)), v = c && (await getPolicy(c.policyId));
  if (!c || !v) return <main className="sheet"><Brand href="/" /><article className="cert"><h1 className="mid">This link doesn't match a policy</h1><p>Ask the business for a new one.</p></article></main>;
  const p = v.policy, t = today(), stop = p.cancelled_on ?? p.end_date, live = v.coverages.filter((x) => x.effective_date <= t && t < (x.ended_on && x.ended_on < stop ? x.ended_on : stop));
  const on = live.length > 0;
  return <main className="sheet"><Brand href="/" tag="unofficial trial demo, certificate check" />
    <p className={on ? "status on" : "status"}><b>{on ? "In force today" : t < p.start_date ? `Starts ${niceDate(p.start_date)}` : "Not in force"}</b><span>Checked {niceDate(t)}</span></p>
    <article className="cert"><header><h1 className="mid">{p.business}</h1><span>{p.number}</span></header>
      <dl className="lines">{c.holder && <div><dt>Certificate holder</dt><dd>{c.holder}</dd></div>}{live.map((x) => <div key={x.id}><dt>{x.name}<small>until {niceDate(x.ended_on && x.ended_on < stop ? x.ended_on : stop)}, {basisOf(x.product).toLowerCase()}</small></dt><dd>{usd(x.insured_value)}</dd></div>)}{!on && <div><dt>Coverage today</dt><dd>None</dd></div>}</dl>
      <p className="fine">This page reads the policy each time it's opened, so it reflects any change to coverage. Unofficial sample for a work trial. Not issued by a real insurer, and not real insurance.</p></article></main>;
}
