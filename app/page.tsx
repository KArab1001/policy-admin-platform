import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Photo } from "@/components/photo";
import { ClaimSteps, Covers, TryDate } from "@/components/play";
import { Site } from "@/components/site";
import { Stage } from "@/components/stage";

const QUICK: [IconName, string, string][] = [["liability", "Instant quote", "/get-started"], ["date", "Fix a date", "/cover"], ["claim", "Report a claim", "/claims"], ["proof", "Get proof", "/cover/documents"], ["broker", "Brokers", "/brokers"]];

export default function Home() {
  return (
    <Site>
      <div className="frame"><Stage /></div>
      <nav className="quick" aria-label="Shortcuts"><span>Go directly to</span>{QUICK.map(([n, t, h]) => <Link key={t} href={h}><Icon n={n} />{t}</Link>)}</nav>
      <section className="band rise"><h2>What you can cover</h2><Covers /></section>
      <section className="sand"><div className="band split2 rise"><div><h2>Wrong start date? Drag it.</h2><p>You see the cost before you agree. Your first bill stays as it was, and the difference goes on a new line.</p><Link className="btn" href="/cover">Change my cover</Link></div><TryDate /></div></section>
      <section className="band rise"><h2>When something goes wrong</h2><ClaimSteps /><p className="fine mid">Sample names and amounts. Paying claims isn't built in this demo.</p></section>
      <section className="band flush rise"><div className="billboard"><Photo name="vendor" w={1600} h={1000} decorative />
        <article><h2>Get a price for your business</h2><p>3 steps. No card until you buy.</p><div className="acts"><Link className="btn" href="/get-started">Get an instant quote</Link></div></article>
        <article><h2>Bring your clients</h2><p>Quote, issue and bill in one place. Earn 10% of what they pay.</p><div className="acts"><Link className="btn line" href="/brokers">For brokers</Link></div></article></div></section>
    </Site>
  );
}
