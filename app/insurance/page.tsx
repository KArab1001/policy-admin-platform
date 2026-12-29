import Link from "next/link";
import { Photo } from "@/components/photo";
import { Finale, Site } from "@/components/site";
import { PRODUCTS, usd } from "@/lib/pricing";
import { COVERS, LIMITS, type CoverKey } from "@/lib/quote";
export const metadata = { title: "Coverage: Corgi (unofficial trial demo)" };

const list = (n: readonly number[]) => n.map((x) => usd(x)).join(" or ");
const ABOUT: Record<CoverKey, { yes: string; no: string; limit: string; deductible: string }> = {
  property: { yes: "Fire, smoke, theft and burst pipes, for contents, stock and equipment.", no: "Flood, earthquake, wear and tear, and the building itself.", limit: "Replacement cost of contents", deductible: "$1,000" },
  liability: { yes: "Third-party bodily injury and property damage.", no: "Injuries to your own employees.", limit: `${list(LIMITS.liability)} per occurrence`, deductible: "None" },
  auto: { yes: "Collision, theft and physical damage to scheduled vehicles.", no: "Vehicles not listed on the policy.", limit: "Current value of each vehicle", deductible: "$1,000" },
  workers: { yes: "Medical expenses and lost wages for work-related injuries.", no: "Injuries outside of work.", limit: "Rated on annual payroll", deductible: "None" },
  cyber: { yes: "Breach response and data recovery after an attack or leak.", no: "Hardware replacement for wear or age.", limit: `${usd(LIMITS.cyber[0])} to ${usd(LIMITS.cyber[2])} per claim`, deductible: "$1,000" },
};
const FAQ = [
  ["Can several coverages go on one policy?", "Yes. Any combination, with a single bill."],
  ["When can a policy start?", "Any day in the next 60 days. Prior claims are referred to an underwriter first."],
  ["Can coverage change mid-term?", "Yes. Premium is prorated from the effective date of the change."],
];
export default function Insurance() {
  return <Site>
    <section className="band coverages"><h1>Coverage</h1>
      <ul>{COVERS.map((c) => { const x = ABOUT[c]; return <li key={c} id={c}><Photo name={c} w={900} h={700} decorative /><div><h2>{PRODUCTS[c].label}</h2>
        <dl className="lines"><div><dt>Covered</dt><dd>{x.yes}</dd></div><div><dt>Not covered</dt><dd>{x.no}</dd></div><div><dt>Limit</dt><dd>{x.limit}</dd></div><div><dt>Deductible</dt><dd>{x.deductible}</dd></div></dl>
        <Link className="btn" href={`/get-started?need=${c}`} aria-label={`Quote ${PRODUCTS[c].label.toLowerCase()}`}>Quote</Link></div></li>; })}</ul></section>
    <section className="band"><h2>Common questions</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <Finale title="Get a quote" text="Five short steps. No payment until you buy." photo="oven"><Link className="btn" href="/get-started">Quote</Link></Finale>
  </Site>;
}
