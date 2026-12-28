import Link from "next/link";
import { Finale, Lead, Site } from "@/components/site";
import { CoverRow } from "@/components/try";
import { liveRates } from "@/lib/prices";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, TRADES, suggested, type CoverKey } from "@/lib/quote";
export const metadata = { title: "Business insurance: Corgi (unofficial trial demo)" };

const ABOUT: Record<CoverKey, { pays: string; not: string; start: number; min: number; max: number; step: number }> = {
  property: { pays: "fire, smoke, theft and burst pipes.", not: "floods and earthquakes.", start: 100_000, min: 20_000, max: 500_000, step: 10_000 },
  liability: { pays: "a customer getting hurt, or damage to their things.", not: "injuries to your own staff.", start: 1_000_000, min: 1_000_000, max: 5_000_000, step: 1_000_000 },
  auto: { pays: "crashes, theft and damage.", not: "vehicles you haven't listed.", start: 40_000, min: 5_000, max: 150_000, step: 5_000 },
  workers: { pays: "medical bills and lost wages.", not: "injuries outside work.", start: 100_000, min: 20_000, max: 1_000_000, step: 20_000 },
  cyber: { pays: "getting back on your feet after a hack or data leak.", not: "worn-out computers.", start: 250_000, min: 250_000, max: 1_000_000, step: 250_000 },
};
const FAQ = [
  ["Which cover do I need?", "Tell us what you do. We tick the usual ones, and you can change them."],
  ["Can I have more than one?", "Yes. Any mix, one bill."],
  ["When does cover start?", "Today, or any day in the next 60. If you've claimed in the last 3 years, an underwriter checks first."],
  ["Can I change it later?", "Any day. You only pay for the days you use."],
  ["Are these real prices?", "No. They're made up for this demo."],
];
export const dynamic = "force-dynamic";
export default async function Insurance() {
  const rates = await liveRates();
  return <Site>
    <Lead title="Five kinds of cover on one policy" photo="Retail shop" film><div className="acts"><Link className="btn" href="/get-started">Get my price</Link><Link className="btn line" href="/brokers">I'm a broker</Link></div></Lead>
    <section className="band"><ul className="coverrows">{COVERS.map((k) => <CoverRow key={k} rate={rates[k]} k={k} {...ABOUT[k]} />)}</ul></section>
    <section className="tan"><div className="band"><h2>What each business usually picks</h2><ul className="trades">{TRADES.map((t) => <li key={t}><Link href={`/get-started?trade=${encodeURIComponent(t)}`}><b>{t}</b><span>{suggested(t).map((k) => PRODUCTS[k].label).join(", ")}</span></Link></li>)}</ul></div></section>
    <section className="band"><h2>Common questions</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <Finale title="Get a price for your business" text="Four questions. No card until you buy." photo="vendor"><Link className="btn" href="/get-started">Get my price</Link></Finale>
  </Site>;
}
