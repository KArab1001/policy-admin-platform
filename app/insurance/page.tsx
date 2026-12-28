import Link from "next/link";
import { Lead, Site } from "@/components/site";
import { PRODUCTS, usd } from "@/lib/pricing";
import { COVERS, TRADES, suggested, type CoverKey } from "@/lib/quote";
export const metadata = { title: "Business insurance: Corgi (unofficial trial demo)" };

const ABOUT: Record<CoverKey, { group: string; pays: string; not: string; unit: number; per: string }> = {
  property: { group: "Property", pays: "Fire, smoke, theft and burst pipes at your premises.", not: "Floods and earthquakes.", unit: 100_000, per: "to replace what's inside" },
  liability: { group: "Business liability", pays: "Claims when a customer or the public is hurt, or their property is damaged.", not: "Injuries to your own staff.", unit: 1_000_000, per: "of limit" },
  auto: { group: "Vehicles", pays: "Crashes, theft and damage to vans, trucks and cars, listed by name.", not: "Vehicles that aren't on the policy.", unit: 40_000, per: "of vehicle value" },
  workers: { group: "People", pays: "Medical bills and lost wages when someone who works for you is hurt on the job.", not: "Injuries outside work.", unit: 100_000, per: "of yearly payroll" },
  cyber: { group: "Cyber", pays: "Getting back up after a hack or a data leak, and telling the people affected.", not: "Old computers that simply wear out.", unit: 250_000, per: "of limit" },
};
const FAQ = [
  ["How do I know which cover my business needs?", "Start with what your business does. We tick what each trade usually needs, and you can change it before you see a price."],
  ["Can I choose more than one kind?", "Yes. One policy can hold any mix of the five, and more than one vehicle. You get one bill and one statement."],
  ["How much does it cost?", "Each price is an amount times a yearly rate. You see every line before you buy, and the rates here are made up for this demo."],
  ["How soon can cover start?", "Today, or any day in the next 60 days. If you've had a claim in the last 3 years, an underwriter checks the quote first."],
  ["Can I change it as my business changes?", "Yes. Add a vehicle, raise an amount, remove a cover or cancel. You only pay for the days you use, and you see the difference before you agree."],
];
export default function Insurance() {
  return <Site>
    <Lead title="Insurance for your business." more="Five kinds, one policy."><div className="acts"><Link className="btn" href="/get-started">Get insured</Link><Link className="btn line" href="/brokers">I'm a broker</Link></div></Lead>
    <section className="band flush"><ul className="catalog">{COVERS.map((k) => { const x = ABOUT[k]; return <li key={k} id={k}><small>{x.group}</small><h2>{PRODUCTS[k].label}</h2>
      <dl><div><dt>It pays out for</dt><dd>{x.pays}</dd></div><div><dt>It doesn't pay out for</dt><dd>{x.not}</dd></div></dl>
      <p><b>{usd((x.unit * 100 * PRODUCTS[k].rateBps) / 10_000)} a year</b><small>for {usd(x.unit * 100)} {x.per}</small></p></li>; })}</ul></section>
    <section className="tan"><div className="band"><h2>What each trade usually needs</h2><ul className="trades">{TRADES.map((t) => <li key={t}><b>{t}</b>{suggested(t).map((k) => <span key={k}>{PRODUCTS[k].label}</span>)}</li>)}</ul></div></section>
    <section className="band"><h2>Questions about business insurance</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section className="close"><h2>Find the right insurance for your business</h2><div className="acts"><Link className="btn" href="/get-started">Get insured</Link><Link className="btn line" href="/signin?as=broker">Broker login</Link></div></section>
  </Site>;
}
