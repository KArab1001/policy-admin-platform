import Link from "next/link";
import { Photo } from "@/components/photo";
import { ClaimSteps } from "@/components/play";
import { Lead, Site } from "@/components/site";
import { Ready } from "@/components/try";
export const metadata = { title: "Claims help: Corgi (unofficial trial demo)" };
const NOW = [["Make sure everyone is safe.", "If someone is hurt or in danger, call 911."], ["Keep records.", "Take photos and don't delete anything."], ["Don't agree to anything yet.", "Talk to us before you settle or pay."]];
export default function Claims() {
  return <Site>
    <Lead title="Something happened? Tell us here" photo="phone"><p>Say what happened in a few lines. We check the day against your cover straight away.</p><div className="acts"><Link className="btn" href="/cover/claims">Sign in and report it</Link></div></Lead>
    <section className="band rise"><div className="beside"><h2>First, right now</h2><dl>{NOW.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div></section>
    <section className="sand"><div className="band split2 rise"><div className="shot"><Photo name="studio" w={1100} h={900} /></div><div><h2>Have this ready</h2><Ready /><div className="acts left"><Link className="btn" href="/cover/claims">Report a claim</Link></div></div></div></section>
    <section className="band rise"><h2>What happens next</h2><ClaimSteps /><p className="fine mid">Sample names and amounts. Paying claims isn't built in this demo.</p></section>
  </Site>;
}
