import Link from "next/link";
import { Icon } from "@/components/icons";
import { Lead, Site } from "@/components/site";
import { PRODUCTS, usd } from "@/lib/pricing";
import { COVERS, TRADES, suggested, type CoverKey } from "@/lib/quote";
export const metadata = { title: "Business insurance: Corgi (unofficial trial demo)" };

const ABOUT: Record<CoverKey, { pays: string; not: string; unit: number; per: string }> = {
  property: { pays: "Fire, smoke, theft, burst pipes.", not: "Floods and earthquakes.", unit: 100_000, per: "to replace what's inside" },
  liability: { pays: "Someone's hurt, or their property is damaged.", not: "Injuries to your own staff.", unit: 1_000_000, per: "of limit" },
  auto: { pays: "Crashes, theft and damage.", not: "Vehicles you haven't listed.", unit: 40_000, per: "of vehicle value" },
  workers: { pays: "Medical bills and lost wages.", not: "Injuries outside work.", unit: 100_000, per: "of yearly payroll" },
  cyber: { pays: "Recovery after a hack or data leak.", not: "Worn-out computers.", unit: 250_000, per: "of limit" },
};
const FAQ = [
  ["Which cover do I need?", "Tell us what you do. We tick the usual ones, and you can change them."],
  ["Can I have more than one?", "Yes. Any mix, one bill."],
  ["When does cover start?", "Today, or any day in the next 60. If you've claimed in the last 3 years, an underwriter checks first."],
  ["Can I change it later?", "Any day. You only pay for the days you use."],
  ["Are these real prices?", "No. They're made up for this demo."],
];
export default function Insurance() {
  return <Site>
    <Lead title="Five covers." more="One policy."><div className="acts"><Link className="btn go" href="/get-started">Get an instant quote</Link><Link className="btn soft" href="/brokers">I'm a broker</Link></div></Lead>
    <section className="band flush"><ul className="catalog">{COVERS.map((k) => { const x = ABOUT[k]; return <li key={k} id={k}><Icon n={k} /><h2>{PRODUCTS[k].label}</h2>
      <dl><div><dt>Pays for</dt><dd>{x.pays}</dd></div><div><dt>Doesn't pay for</dt><dd>{x.not}</dd></div></dl>
      <p><b>{usd((x.unit * 100 * PRODUCTS[k].rateBps) / 10_000)} a year</b><small>for {usd(x.unit * 100)} {x.per}</small></p></li>; })}</ul></section>
    <section className="tan"><div className="band"><h2>What businesses like yours <em>pick</em></h2><ul className="trades">{TRADES.map((t) => <li key={t}><b>{t}</b>{suggested(t).map((k) => <span key={k}>{PRODUCTS[k].label}</span>)}</li>)}</ul></div></section>
    <section className="band"><h2>Quick <em>answers</em></h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section className="finale"><h2>Get covered <em>today.</em></h2><div className="acts"><Link className="btn go" href="/get-started">Get an instant quote</Link></div></section>
  </Site>;
}
