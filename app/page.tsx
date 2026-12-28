import Link from "next/link";
import { TRADES } from "@/lib/quote";
import { PRODUCTS, usd } from "@/lib/pricing";
export const metadata = { title: "Poise: insurance for the business of beauty" };

const yearly = (p: keyof typeof PRODUCTS, value: number) => usd(Math.round((value * 100 * PRODUCTS[p].rateBps) / 10000));
const SMALL = [
  ["Lost income", "Pays you while the studio is closed for repairs.", `${yearly("income", 100_000)} a year for $100,000`],
  ["General liability", "If a client is hurt in your studio and makes a claim.", `${yearly("liability", 1_000_000)} a year for $1 million`],
  ["Umbrella", "Extra for very large claims, on top of general liability.", `${yearly("umbrella", 1_000_000)} a year for $1 million`],
];
export default function Home() {
  return (
    <div className="home">
      <p className="banner">Built for the Corgi work trial. An independent concept, not a Corgi product or real insurance.</p>
      <header className="bar1"><Link href="/" className="brand">Poise</Link>
        <nav aria-label="Main"><a href="#cover">Cover</a><a href="#changes">Changes</a><a href="#brokers">Brokers</a><Link href="/cover/claims">Report a claim</Link></nav>
        <div className="acts"><details className="login"><summary className="btn line">Log in</summary><div><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Admin</Link></div></details><Link className="btn" href="/get-started">Get started</Link></div></header>
      <main>
        <section className="hero"><h1>Insurance for the business of beauty.</h1><p>See your price in 3 short steps. Buy, change or cancel your cover online, and see what every change costs before you agree to it.</p>
          <div className="acts"><Link className="btn" href="/get-started">Get insured</Link><Link className="btn line" href="/signin?as=broker">I'm a broker</Link></div>
          <img src="/scene.webp" width="1740" height="810" alt="A studio owner at her counter, with a hair appointment on one side and a nail appointment on the other" /></section>
        <ul className="strip" aria-label="Who we insure">{TRADES.map((t) => <li key={t}>{t}s</li>)}</ul>
        <nav className="quick" aria-label="Shortcuts"><span>Go directly to</span><Link href="/get-started">Get a quote</Link><Link href="/cover/changes">Fix a start date</Link><Link href="/cover/billing">Pay a bill</Link><Link href="/cover/documents">Get a certificate</Link></nav>

        <section className="band" id="cover"><h2>Cover what the studio runs on</h2>
          <div className="bento">
            <article className="tall"><h3>Commercial property</h3><p>Your fit-out, furniture and stock, if there's a fire, theft or burst pipe.</p>
              <div className="mini"><dl><div><dt>Insured for</dt><dd>$120,000</dd></div><div><dt>Yearly rate</dt><dd>1.20%</dd></div><div className="sum"><dt>Price for the year</dt><dd>{yearly("studio", 120_000)}</dd></div></dl></div></article>
            <article className="tall peach"><h3>Treatment equipment</h3><p>Lasers and other machines, listed by name. Buy one halfway through the year and only pay for the days left.</p>
              <div className="mini"><p><b>Laser machine</b><span>$40,000</span></p><div className="track"><i className="on" style={{ left: "24%", right: 0 }} /></div><p><span>Added in month 4</span><span>$4 a day</span></p></div></article>
            {SMALL.map(([t, d, p]) => <article key={t}><h3>{t}</h3><p>{d}</p><b>{p}</b></article>)}
          </div><p className="fine">Sample prices for this demo.</p></section>

        <section className="dark"><div>
          <article id="changes" className="sky"><h2>Wrong start date? Fix it yourself.</h2><p>Pick the right day and the price updates while you look. Your first bill stays on the statement, with the correction under it.</p>
            <div className="mini"><dl><div><dt>Paid so far</dt><dd>$2,900.00</dd></div><div><dt>7 days earlier</dt><dd>+$55.62</dd></div><div className="sum"><dt>Extra to pay</dt><dd>$55.62</dd></div></dl></div></article>
          <article id="brokers"><h2>Bring your clients to Poise</h2><p>Quote for them, see who stopped halfway and finish it together. You earn 10% of what they pay.</p>
            <div className="mini"><dl><div><dt>Stopped halfway</dt><dd>Lacquer Lane</dd></div><div><dt>Ready to buy</dt><dd>Peach and Co</dd></div><div><dt>Renewing soon</dt><dd>Crown and Comb</dd></div></dl></div>
            <Link className="btn ink" href="/signin?as=broker">Broker login</Link></article>
        </div></section>

        <section className="close"><h2>Beauty is in the eye of the insured.</h2><div className="acts"><Link className="btn" href="/get-started">Get insured</Link></div></section>
      </main>
      <footer><Link href="/" className="brand">Poise</Link><nav aria-label="Footer"><Link href="/get-started">Get a quote</Link><Link href="/signin">Customer login</Link><Link href="/signin?as=broker">Broker login</Link><Link href="/signin?as=admin">Admin login</Link></nav><p className="fine">Studios, people, prices and terms are made up for this demo. Artwork is our own.</p></footer>
    </div>
  );
}
