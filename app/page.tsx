import Link from "next/link";
import { Quick, Site } from "@/components/site";
import { TRADE_PLURALS } from "@/lib/quote";
import { PRODUCTS, usd } from "@/lib/pricing";

const yearly = (p: keyof typeof PRODUCTS, value: number) => usd(Math.round((value * 100 * PRODUCTS[p].rateBps) / 10000));
const SMALL = [
  ["General liability", "If someone is hurt or their property is damaged, and they make a claim against you.", `${yearly("liability", 1_000_000)} a year for $1 million`],
  ["Workers' compensation", "Medical bills and lost wages if someone who works for you is hurt on the job.", `${yearly("workers", 100_000)} a year for each $100,000 of payroll`],
  ["Cyber", "Getting back up after a hack or a data leak, and telling the people affected.", `${yearly("cyber", 250_000)} a year for $250,000`],
];
export default function Home() {
  return (
    <Site>
        <section className="hero"><h1>Insurance for the business you run.</h1><p>Five kinds of commercial insurance on one policy. Buy it, change it or cancel it online, and see what every change costs before you agree to it.</p>
          <div className="acts"><Link className="btn" href="/get-started">Get insured</Link><Link className="btn line" href="/signin?as=broker">I'm a broker</Link></div>
          <img src="/scene.webp" width="1740" height="810" alt="A shop owner at her counter, with a builder and a chef on one side and a courier with a delivery van on the other" /></section>
        <ul className="strip" aria-label="Who we insure">{TRADE_PLURALS.map((t) => <li key={t}>{t}</li>)}</ul>
        <Quick />

        <section className="band" id="cover"><h2>Cover what your business runs on</h2>
          <div className="bento">
            <article className="tall"><h3>Commercial property</h3><p>Your fit-out, equipment and stock, if there's a fire, theft or burst pipe.</p>
              <div className="mini"><dl><div><dt>Insured for</dt><dd>$120,000</dd></div><div><dt>Yearly rate</dt><dd>1.20%</dd></div><div className="sum"><dt>Price for the year</dt><dd>{yearly("property", 120_000)}</dd></div></dl></div></article>
            <article className="tall peach"><h3>Commercial auto</h3><p>Vans, trucks and cars, listed by name. Add one halfway through the year and only pay for the days left.</p>
              <div className="mini"><p><b>Delivery van</b><span>$40,000</span></p><div className="track"><i className="on" style={{ left: "24%", right: 0 }} /></div><p><span>Added in month 4</span><span>$4 a day</span></p></div></article>
            {SMALL.map(([t, d, p]) => <article key={t}><h3>{t}</h3><p>{d}</p><b>{p}</b></article>)}
          </div><p className="fine">Sample prices for this demo. <Link href="/insurance">See what each one pays for</Link></p></section>

        <section className="dark"><div>
          <article id="changes" className="sky"><h2>Wrong start date? Fix it yourself.</h2><p>Pick the right day and the price updates while you look. Your first bill stays on the statement, with the correction under it.</p>
            <div className="mini"><dl><div><dt>Paid so far</dt><dd>$2,900.00</dd></div><div><dt>7 days earlier</dt><dd>+$55.62</dd></div><div className="sum"><dt>Extra to pay</dt><dd>$55.62</dd></div></dl></div></article>
          <article id="brokers"><h2>Manage every client in one place</h2><p>Quote for them, issue the policy, change its cover during the year or cancel it. You earn 10% of what they pay.</p>
            <div className="mini"><dl><div><dt>Stopped halfway</dt><dd>Maple Lane Deli</dd></div><div><dt>Ready to buy</dt><dd>Peach and Co</dd></div><div><dt>Renewing soon</dt><dd>Crown Builders</dd></div></dl></div>
            <div className="acts left"><Link className="btn ink" href="/brokers">How it works</Link><Link className="btn line" href="/signin?as=broker">Broker login</Link></div></article>
        </div></section>

        <section className="band"><h2>Claims, from start to finish</h2><ol className="steps">
          <li><h3>Get ready</h3><p>See what to do now and what to have to hand.</p></li><li><h3>Report it</h3><p>Pick the cover and the day. We check the date against your policy straight away.</p></li><li><h3>Follow it</h3><p>You get a claim number, and it stays in your account.</p></li></ol>
          <div className="acts mid"><Link className="btn ink" href="/claims">Claims help</Link></div></section>
        <section className="close"><h2>Get back to running your business.</h2><div className="acts"><Link className="btn" href="/get-started">Get insured</Link></div></section>
    </Site>
  );
}
