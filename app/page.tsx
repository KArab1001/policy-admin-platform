import Link from "next/link";
import { Covered } from "@/components/covered";
import { CoverTimeline } from "@/components/cover-timeline";
import { Site } from "@/components/site";
import { PRODUCTS, addDays, priceCharge, termEnd, usd, type ProductKey } from "@/lib/pricing";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";

const KINDS: [ProductKey, string, number, string][] = [
  ["property", "Your fit-out, equipment and stock, if there's a fire, theft or burst pipe.", 100_000, "for $100,000 of contents"],
  ["liability", "A customer is hurt, or their property is damaged, and they claim against you.", 1_000_000, "for a $1 million limit"],
  ["auto", "Vans, trucks and cars, each listed by name.", 40_000, "for a $40,000 van"],
  ["workers", "Medical bills and lost wages if someone who works for you is hurt on the job.", 100_000, "for $100,000 of payroll"],
  ["cyber", "Getting back up after a hack or a data leak.", 250_000, "for a $250,000 limit"],
];
/** A made-up policy, priced by the real engine, so the homepage shows the product and not a picture of it. */
function sample(t: string) {
  const start = addDays(t, -120), end = termEnd(start), rows: [string, ProductKey, string, number, string][] = [["a", "property", "Commercial property", 12_000_000, start], ["b", "liability", "General liability", 100_000_000, start], ["c", "auto", "Delivery van", 4_000_000, addDays(start, 75)]];
  const priced = rows.map(([id, product, name, value, from]) => ({ id, product, name, value, from, calc: priceCharge({ insuredValue: value, rateBps: PRODUCTS[product].rateBps, from, termStart: start, termEnd: end }) }));
  return { policy: { start_date: start, end_date: end, cancelled_on: null, rated_from: null }, covers: priced.map((x) => ({ id: x.id, name: x.name, insured_value: x.value, annual: x.calc.annual, effective_date: x.from, product: x.product, ended_on: null, replaces: null })), ledger: priced.map((x) => ({ id: x.id, coverage_id: x.id, type: "charge", amount: x.calc.amount, calc: x.calc })) as any };
}
export default function Home() {
  const t = today(), s = sample(t);
  return (
    <Site>
      <section className="hero"><div><h1>Know you're covered before anything goes wrong.</h1><p>Five kinds of business insurance on one policy. Ask it a question, change it any day, and see what every dollar pays for.</p>
        <div className="acts left"><Link className="btn hot" href="/get-started">Get a price</Link><Link className="btn line" href="/brokers">I'm a broker</Link></div>
        <img src="/scene.webp" width="1740" height="810" alt="A shop owner at her counter, with a builder and a chef on one side and a courier with a delivery van on the other" /></div>
        <Covered /></section>
      <section className="field"><div className="band"><h2>Slide through your year</h2><p className="lede">Green is time you're covered. Pick any day to see what's in force and how much you've used. This van joined partway through, so it only costs what's left.</p>
        <div className="sampleyear"><CoverTimeline {...s} today={t} /></div></div></section>
      <section className="band"><h2>Five kinds, one bill</h2><ul className="kinds">{KINDS.map(([k, text, v, per]) => <li key={k}><Link href={`/insurance#${k}`}><h3>{PRODUCTS[k].label}</h3><p>{text}</p><p className="cost"><b>{usd((v * 100 * PRODUCTS[k].rateBps) / 10_000)}</b> a year {per}</p></Link></li>)}</ul></section>
      <section className="pine"><div className="band duo"><div><h2>Something happened?</h2><p>Report it online. We check the day against your cover straight away, then you can follow each step until it's decided.</p><Link className="btn hot" href="/claims">Start here</Link></div>
        <div><h2>Selling insurance?</h2><p>Quote, issue, bill, change and cancel from one client record. Send a certificate link that never goes out of date.</p><Link className="btn line" href="/brokers">See the broker side</Link></div></div></section>
    </Site>
  );
}
