import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { InstantQuote } from "@/components/instant-quote";
import { Picture } from "@/components/picture";
import { Site } from "@/components/site";
import { PRODUCTS, usd } from "@/lib/pricing";

const QUICK: [IconName, string, string][] = [["liability", "Instant quote", "/get-started"], ["date", "Fix a date", "/cover"], ["claim", "Report a claim", "/claims"], ["proof", "Get proof", "/cover/documents"], ["broker", "Brokers", "/brokers"]];
const yearly = (k: "property" | "liability" | "auto" | "workers" | "cyber", v: number) => `${usd((v * 100 * PRODUCTS[k].rateBps) / 10_000)} a year`;
const Shortcuts = () => <nav className="quick" aria-label="Shortcuts"><span>Go directly to</span>{QUICK.map(([n, t, h]) => <Link key={t} href={h}><Icon n={n} />{t}</Link>)}</nav>;

export default function Home() {
  return (
    <Site>
      <div className="frame">
        <section className="hero"><h1>Instant insurance for every business</h1><p>See your price in 3 steps, buy online and be covered today.</p>
          <div className="acts"><Link className="btn" href="/get-started">Get an instant quote</Link><Link className="btn line" href="/brokers">I'm a broker</Link></div>
          <Picture name="street" /></section>
      </div>
      <Shortcuts />

      <section className="band"><h2>What would it cost your business?</h2><InstantQuote /></section>

      <section className="sand"><div className="band"><h2>What you can cover</h2>
        <div className="bento">
          <Link className="big" href="/insurance#property"><h3>Commercial property</h3><p>{yearly("property", 100_000)}</p><i aria-hidden="true">→</i><Picture name="shop" /></Link>
          <Link className="big" href="/insurance#auto"><h3>Commercial auto</h3><p>{yearly("auto", 40_000)}</p><i aria-hidden="true">→</i><Picture name="van" /></Link>
          <Link href="/insurance#workers"><h3>Workers' compensation</h3><p>{yearly("workers", 100_000)}</p><i aria-hidden="true">→</i><Picture name="work" /></Link>
          <Link href="/insurance#liability"><h3>General liability</h3><p>{yearly("liability", 1_000_000)}</p><i aria-hidden="true">→</i><Picture name="wet" /></Link>
          <Link href="/insurance#cyber"><h3>Cyber</h3><p>{yearly("cyber", 250_000)}</p><i aria-hidden="true">→</i><Picture name="cyber" /></Link>
        </div></div></section>

      <section className="band split2"><div className="sandcard"><div className="slip"><small>Extra to pay</small><b className="figure">$28.00</b><div className="shiftbar"><span className="more" style={{ display: "block", width: "14%", height: "100%" }} /></div>
          <dl className="lines"><div><dt>Delivery van</dt><dd>7 days earlier</dd></div><div><dt>First bill</dt><dd>Kept</dd></div></dl></div></div>
        <div><h2>Fix a start date and see the cost first</h2><p>Did cover begin earlier than we thought? Pick the right day. Your first bill stays as it was, and the difference goes on a new line.</p><Link className="btn" href="/cover">Change my cover</Link></div></section>

      <section><div className="band pair flush">
        <article><Icon n="broker" /><h2>Bring your clients</h2><p>Quote, issue and bill in one place, and earn 10% of what they pay.</p><div className="acts"><Link className="btn" href="/brokers">How it works</Link><Link className="btn line" href="/signin?as=broker">Broker login</Link></div></article>
        <article className="peach"><Icon n="claim" /><h2>When something goes wrong</h2><p>Report it online, then follow the claim until it's decided.</p><div className="acts"><Link className="btn" href="/claims">Report a claim</Link></div></article></div></section>

      <section className="band"><h2>How a claim works</h2>
        <ol className="shots" aria-label="How a claim works">
          <li><div aria-hidden="true"><div><h3>Report a claim</h3><small>Which cover?</small><p className="field">Commercial property</p><small>What happened?</small><p className="field tall">A pipe burst overnight.</p><span className="btn">Send it</span></div></div><p>1. Say which cover it's for and what happened</p></li>
          <li><div aria-hidden="true"><div><h3>Claim C-2048 <span className="tag">In review</span></h3><ol className="track3"><li className="done">Reported</li><li className="done"><b>In review</b></li><li>Decided</li></ol><dl className="lines"><div><dt>Happened on</dt><dd>Dec 3, 2026</dd></div><div><dt>Cover that day</dt><dd>In force</dd></div><div><dt>Your estimate</dt><dd>$9,000</dd></div></dl></div></div><p>2. See when someone picks it up</p></li>
          <li><div aria-hidden="true"><div><h3>Claim C-2048 <span className="tag ok">Approved</span></h3><small>We'd pay</small><b className="figure">$8,000</b><dl className="lines"><div><dt>Your estimate</dt><dd>$9,000</dd></div><div><dt>You pay first</dt><dd>−$1,000</dd></div></dl></div></div><p>3. See what we'd pay and why</p></li>
        </ol><p className="fine mid">Sample names and amounts. Paying claims isn't built in this demo.</p></section>

      <section className="finale"><h2>Get a price for your business</h2><div className="acts"><Link className="btn line" href="/get-started">Get an instant quote</Link><Link className="btn" href="/insurance">What we cover</Link></div></section>
    </Site>
  );
}
