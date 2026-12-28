import Link from "next/link";
import { Photo, type PhotoName } from "@/components/photo";
import { Covers } from "@/components/play";
import { Site } from "@/components/site";
import { Stage } from "@/components/stage";
import { Story } from "@/components/story";
import { liveRates } from "@/lib/prices";

const REASONS: [string, string, string, PhotoName][] = [["My landlord wants proof", "property", "Cover what's inside, and send a certificate.", "keys"], ["A client asked for it", "liability", "Pick the amount in your contract.", "handshake"], ["I'm hiring", "workers", "Look after staff who get hurt at work.", "crew"], ["I bought a van", "auto", "Cover it from the day you got it.", "driver"]];
export const dynamic = "force-dynamic";
export default async function Home() {
  const rates = await liveRates();
  return (
    <Site>
      <Stage rates={rates} />
      <section className="reasons"><h2>Why do you need it?</h2><ul>{REASONS.map(([t, k, d, p]) => <li key={k}><Link href={`/get-started?need=${k}`}><Photo name={p} w={700} h={860} decorative /><span><b>{t}</b><small>{d}</small></span></Link></li>)}</ul></section>
      <section className="story"><h2>One flower shop, one year</h2><Story rates={rates} /></section>
      <section className="band rise"><h2>What you can cover</h2><Covers rates={rates} /></section>
      <section className="band flush rise"><div className="billboard"><Photo name="flowers" w={1600} h={1000} decorative />
        <article><h2>See your own year</h2><p>Four questions. You see the price before we ask your name.</p><div className="acts"><Link className="btn" href="/get-started">Get my price</Link></div></article>
        <article><h2>Bring your clients</h2><p>Quote, issue and bill in one place. Earn 10% of what they pay.</p><div className="acts"><Link className="btn line" href="/brokers">For brokers</Link></div></article></div></section>
    </Site>
  );
}
