import "./home.css";
import Link from "next/link";
import { Advantage, Backdrop } from "@/components/advantage";
import { Climb } from "@/components/climb";
import { Launch } from "@/components/launch";
import { Lit } from "@/components/lit";
import { Clip } from "@/components/motion";
import { Sheets } from "@/components/sheets";
import { Site } from "@/components/site";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, PAYS, STATES, TRADES } from "@/lib/quote";

const GO = [["Claims", "/signin?to=claims"], ["Certificates", "/signin?to=documents"], ["Billing", "/signin?to=billing"], ["Renewal", "/signin?to=renewal"], ["Broker login", "/signin?as=broker"]];
/** The fictional businesses in the sample data. */
const MARKS: [string, string, number][] = [["crown-builders", "Crown Builders", 148], ["harvest-house", "Harvest House Cafe", 235], ["velvet-chair", "Velvet Chair Furniture", 204], ["cole-electric", "Cole Electric", 213], ["amara", "Amara Foods", 114], ["hill-street", "Hill Street Books", 204], ["second-coat", "Second Coat Painting", 190], ["rao", "Rao Logistics", 163], ["peach-and-co", "Peach and Co", 142], ["maple-lane", "Maple Lane Deli", 189]];
/** Each one starts a quote with the business type already chosen. The florist plays once and holds its last frame. The others loop. */
const TRADE = [["retail", "Retail", "Retail shop", 1280, 720], ["restaurants", "Restaurants", "Restaurant", 960, 540], ["contractors", "Contractors", "Contractor", 960, 540]] as const;
const Rows = ({ rows }: { rows: [string, string][] }) => <dl>{rows.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>;
const Head = ({ title, no }: { title: string; no: string }) => <header><b>{title}</b><span>{no}</span></header>;
const PAGES = [
  { name: "Policy", say: "Five coverages, one term and one renewal date.", sheet: <><Head title="Policy declarations" no="Sample" /><Rows rows={[["Named insured", "Harvest House Cafe"], ["Policy term", "12 months"], ["Commercial property", "Replacement cost"], ["General liability", "$1,000,000 per occurrence"], ["Workers’ compensation", "Rated on payroll"], ["Property deductible", "$1,000"]]} /><p>Coverage applies to losses during the policy term, at the insured premises and elsewhere as stated.</p></> },
  { name: "Certificate", say: "Issued to a landlord, lender or client in one step.", sheet: <><Head title="Certificate of insurance" no="Sample" /><Rows rows={[["Certificate holder", "Alder Property Management"], ["Insured", "Harvest House Cafe"], ["Coverage", "General liability"], ["Limit", "$1,000,000 per occurrence"], ["Status", "Active when checked"]]} /><div className="stamp"><b>Verified</b><span>The holder’s link shows current coverage.</span></div></> },
  { name: "Billing", say: "Each line states the rate, the days and the sum.", sheet: <><Head title="Statement of account" no="Sample" /><Rows rows={[["Annual premium", "Insured value × rate"], ["Earned premium", "Annual premium × days ÷ 365"], ["Mid-term change", "Difference, prorated"], ["Cancellation", "Unearned premium refunded"], ["Cancellation fee", "None"]]} /><p>Original charges are never edited. A correction posts as its own line.</p></> },
  { name: "Claim", say: "Date of loss is checked against coverage when filed.", sheet: <><Head title="Notice of loss" no="Sample" /><Rows rows={[["Coverage", "Commercial auto"], ["Vehicle", "Pickup truck"], ["Description", "Rear bumper and tailgate, parking lot collision"], ["In force on date of loss", "Yes"]]} /><ol className="track3"><li className="done">Reported</li><li className="done">In review</li><li>Decided</li></ol></> },
];
export default function Home() {
  const strip = (hide?: boolean) => <ul aria-hidden={hide || undefined}>{MARKS.map(([f, n, w]) => <li key={f}><img src={`/marks/${f}.svg`} width={w} height={30} alt={hide ? "" : n} /></li>)}</ul>;
  return (
    <Site>
      <Launch><Link className="btn" href="/get-started">Quote</Link><Link className="btn line" href="/insurance">Coverage</Link></Launch>
      <section className="marks" aria-label="Sample businesses in this demo"><p>Sample businesses in this demo</p><div className="belt">{strip()}{strip(true)}</div></section>
      <nav className="direct" aria-label="Go directly to"><span>Go directly to</span>{GO.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>

      <section className="intro"><h2>Commercial insurance, from quote to claim</h2>
        <Lit>Corgi puts property, liability, auto, workers’ compensation and cyber on a single policy. It is quoted online, rated by the day, and serviced by the customer, the broker and the carrier from the same record.</Lit>
        <dl className="figures"><div><dt>Coverages on one policy</dt><dd>5</dd></div><div><dt>Days a quote is held</dt><dd>30</dd></div><div><dt>Cancellation fee</dt><dd>$0</dd></div><div><dt>States open for sale</dt><dd>{Object.keys(STATES).length}</dd></div></dl></section>

      <section className="filing"><h2>The policy file</h2><Sheets pages={PAGES} /></section>

      <Climb />

      <section className="work3"><h2>Industries</h2><ul>{TRADE.map(([clip, name, trade, w, h]) => <li key={clip}><Link href={`/get-started?trade=${encodeURIComponent(trade)}`}><Clip name={clip} w={w} h={h} once={clip === "retail"} /><b>{name}</b></Link></li>)}</ul></section>

      <section className="float"><h2>What you can cover</h2><ul>{COVERS.map((c, i) => <li key={c}><Link href={`/insurance#${c}`} style={{ "--sky": `url(/sky/c${i}.webp)` } as React.CSSProperties}><img src={`/sky/${c}.webp`} width={760} height={760} alt="" loading="lazy" /><span><b>{PRODUCTS[c].label}</b><small>{PAYS[c]}</small></span></Link></li>)}</ul></section>

      <figure className="pull"><blockquote>Earned premium is the annual premium × days in force ÷ days in the term. Anything billed above that is refunded.</blockquote><figcaption><Link href="/legal/refunds">Policy terms, Cancellation and refunds</Link></figcaption></figure>

      <section className="space"><Backdrop name="orbit" /><div className="inner"><h2>Our advantage</h2><Advantage /></div></section>

      <section className="claimflow"><header><h2>Claims, from report to decision</h2><Link className="btn" href="/claims">Claims</Link></header><ol>
        <li><div aria-hidden="true"><p>Coverage<b>Commercial property</b></p><p>Date of loss<b>Within the policy term</b></p><p>Description<b>Burst pipe damaged flour stock and a prep table.</b></p></div><h3>Report</h3><span>Online, by the customer or their broker.</span></li>
        <li><div aria-hidden="true"><ol className="track3"><li className="done">Reported</li><li className="done">In review</li><li>Decided</li></ol><p>Assigned to<b>Claims adjuster</b></p><p>In force on date of loss<b>Yes</b></p></div><h3>Review</h3><span>An adjuster checks the loss against the policy.</span></li>
        <li><div aria-hidden="true"><p>Decision<b className="live">Approved</b></p><p>Deductible<b>$1,000</b></p><p>Notice<b>Sent by email and shown under Claims</b></p></div><h3>Decision</h3><span>The outcome and the reason are recorded on the policy.</span></li></ol></section>

      <section className="agency"><div className="words"><h2>For brokers</h2><p>Add a client, quote on their behalf, or send a link and let them finish and pay. Commission is tracked on every policy.</p><Link className="btn" href="/brokers">Brokers</Link></div>
        <div className="deskview" aria-hidden="true"><img src="/sky/broker.webp" width={900} height={900} alt="" loading="lazy" /><div className="book"><header><b>Clients</b><span>Sample</span></header>{[["Crown Builders", "Renewal due"], ["Maple Lane Deli", "Quote started"], ["Peach and Co", "2 options quoted"], ["Harvest House Cafe", "Active"], ["Hill Street Books", "Active"]].map(([a, b]) => <p key={a}><b>{a}</b><span>{b}</span></p>)}</div></div></section>

      <section className="last"><img src="/sky/morning.webp" width={2000} height={1000} alt="" loading="lazy" /><form action="/get-started"><h2>Start a quote</h2><div><select name="trade" required defaultValue="" aria-label="Business type"><option value="" disabled>Business type</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select><button className="btn">Quote</button></div></form></section>
    </Site>
  );
}
