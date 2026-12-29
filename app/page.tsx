import Link from "next/link";
import { Art } from "@/components/art";
import { Launch } from "@/components/launch";
import { Clip } from "@/components/motion";
import { Site } from "@/components/site";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, PAYS } from "@/lib/quote";
const GO = [["Claims", "/signin?to=claims"], ["Certificates", "/signin?to=documents"], ["Billing", "/signin?to=billing"], ["Renewal", "/signin?to=renewal"], ["Broker login", "/signin?as=broker"]];
export default function Home() {
  return (
    <Site>
      <Launch><Link className="btn" href="/get-started">Quote</Link><Link className="btn line" href="/insurance">Coverage</Link></Launch>
      <nav className="direct" aria-label="Go directly to"><span>Go directly to</span>{GO.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      <section className="band"><h2>What you can cover</h2><ul className="tiles">{COVERS.map((c) => <li key={c}><Link href={`/insurance#${c}`}><h3>{PRODUCTS[c].label}</h3><p>{PAYS[c]}</p><Art name={c} /></Link></li>)}</ul></section>
      <section className="opening"><div className="words"><h2>One commercial policy</h2><p>Property, general liability, commercial auto, workers&rsquo; compensation and cyber, with one renewal date and one statement.</p><Link className="btn line" href="/insurance">Compare</Link></div><Art name="desk" /></section>
      <section className="band trades"><h2>Industries</h2><div>
        <figure><Clip name="retail" w={1280} h={720} once /><figcaption>Retail</figcaption></figure>
        <figure><Clip name="restaurants" w={960} h={540} /><figcaption>Restaurants</figcaption></figure>
        <figure><Clip name="contractors" w={960} h={540} /><figcaption>Contractors</figcaption></figure></div></section>
      <section className="sand"><div className="band pairs">
        <article><h2>For brokers</h2><p>Quote, issue and service policies for your clients.</p><Link className="btn" href="/brokers">Explore</Link><Art name="broker" /></article>
        <article><h2>File a claim</h2><p>Report a loss and follow it through to a decision.</p><Link className="btn" href="/claims">Start</Link><Art name="claim" /></article></div></section>
    </Site>
  );
}
