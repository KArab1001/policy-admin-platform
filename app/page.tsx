import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { InstantQuote } from "@/components/instant-quote";
import { Scene } from "@/components/scene";
import { Site } from "@/components/site";
import { PRODUCTS, usd } from "@/lib/pricing";

const KINDS: [IconName, string, number, string][] = [
  ["property", "Fire, theft, burst pipes.", 100_000, "$100,000 of contents"],
  ["liability", "A customer gets hurt.", 1_000_000, "$1 million limit"],
  ["auto", "Vans, trucks and cars.", 40_000, "$40,000 van"],
  ["workers", "Your team gets hurt.", 100_000, "$100,000 payroll"],
  ["cyber", "Hacks and data leaks.", 250_000, "$250,000 limit"],
];
export default function Home() {
  return (
    <Site>
      <section className="hero"><h1>Business insurance, <em className="mark">instantly.</em></h1><p>3 steps. Your price. You're covered.</p>
        <div className="acts"><Link className="btn go" href="/get-started">Get an instant quote</Link><Link className="btn soft" href="/brokers">I'm a broker</Link></div></section>
      <section className="stage"><InstantQuote /><div className="show"><h2>Tap your business. <em>See your price.</em></h2><Scene /></div></section>
      <dl className="nums"><div><dt>steps to a price</dt><dd>3</dd></div><div><dt>covers, one policy</dt><dd>5</dd></div><div><dt>phone calls</dt><dd>0</dd></div></dl>

      <section className="band"><h2>Pick what you <em>need.</em></h2>
        <ul className="tilesx">{KINDS.map(([k, text, v, per]) => <li key={k}><Link href={`/insurance#${k}`}><Icon n={k} /><h3>{PRODUCTS[k].label}</h3><p>{text}</p><p className="cost"><b>{usd((v * 100 * PRODUCTS[k].rateBps) / 10_000)}</b> a year<small>{per}</small></p></Link></li>)}
          <li className="all"><Link href="/get-started"><h3>Mix them. Pay one bill.</h3><span className="btn go">Get an instant quote</span></Link></li></ul></section>

      <section className="night"><div className="band"><h2>Quick. Simple. <em>Done.</em></h2>
        <ol><li><h3>Tell us what you do</h3></li><li><h3>See your price move</h3></li><li><h3>Pay and you're covered</h3></li></ol></div></section>

      <section className="band"><h2>Change it in <em>seconds.</em></h2>
        <div className="trio">
          <article><h3>Wrong start date?</h3><dl><div><dt>7 days earlier</dt><dd>+$28.00</dd></div><div><dt>First bill</dt><dd>Kept</dd></div></dl><p>Fix it. See the cost first.</p></article>
          <article><h3>Something happened?</h3><ol className="track3"><li className="done">Reported</li><li className="done" aria-current="step">In review</li><li>Decided</li></ol><p><Link href="/claims">Report a claim</Link></p></article>
          <article><h3>Need proof?</h3><dl><div><dt>Certificate</dt><dd>Ready</dd></div><div><dt>Live link</dt><dd>On</dd></div></dl><p>Send it to your landlord.</p></article>
        </div></section>

      <section className="finale"><h2>Get covered <em>today.</em></h2><div className="acts"><Link className="btn go" href="/get-started">Get an instant quote</Link></div></section>
    </Site>
  );
}
