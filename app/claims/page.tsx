import Link from "next/link";
import { Lead, Site } from "@/components/site";
export const metadata = { title: "Claims help: Corgi (unofficial trial demo)" };
const NOW = [["Make sure everyone is safe", "Danger or injury? Call 911."], ["Keep records", "Take photos. Delete nothing."], ["Don't agree to anything yet", "Don't settle or pay before we talk."]];
const READY = ["Your login", "Which cover", "The date", "What happened", "A rough cost"];
const NEXT = [["You report it", "We check your cover instantly."], ["You get a claim number", "Straight away."], ["You follow it", "Every step, online."]];
export default function Claims() {
  return <Site>
    <Lead title="Report it." more="In minutes."><div className="acts"><Link className="btn go" href="/cover/claims">Sign in and report it</Link></div></Lead>
    <section className="tan"><div className="band"><h2>Do this <em>now</em></h2><ol className="steps plain">{NOW.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></div></section>
    <section className="band"><h2>Have this <em>ready</em></h2><div className="ready">{READY.map((t) => <label key={t}><input type="checkbox" />{t}</label>)}</div></section>
    <section className="tan"><div className="band"><h2>What happens <em>next</em></h2><ol className="steps">{NEXT.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol><p className="fine">Paying claims isn't built in this demo.</p></div></section>
    <section className="finale"><h2>Ready to <em>report?</em></h2><div className="acts"><Link className="btn go" href="/cover/claims">Report a claim</Link></div></section>
  </Site>;
}
