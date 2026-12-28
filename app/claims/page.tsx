import Link from "next/link";
import { Lead, Site } from "@/components/site";
export const metadata = { title: "Claims help: Corgi (unofficial trial demo)" };
const NOW = [["Make sure everyone is safe", "Call 911 if someone is hurt or there's still danger."], ["Keep records", "Take photos. Don't delete emails, files or logs about what happened."], ["Don't agree to anything yet", "Talk to us before you accept a settlement or pay the other side."]];
const READY = ["Your policy, so sign in first", "Which cover it's for", "The day it happened", "What happened, in your own words", "A rough cost"];
const NEXT = [["You report it", "We check the day against your cover straight away."], ["You get a claim number", "Use it whenever you contact us."], ["You follow it", "See when someone is looking at it, and what they decide."]];
export default function Claims() {
  return <Site>
    <Lead title="File a claim." more="We'll take it one step at a time."><div className="acts"><Link className="btn" href="/cover/claims">Sign in and report it</Link></div></Lead>
    <section className="tan"><div className="band"><h2>Do this now</h2><ol className="steps plain">{NOW.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></div></section>
    <section className="band"><h2>What to have ready</h2><div className="ready">{READY.map((t) => <label key={t}><input type="checkbox" />{t}</label>)}</div></section>
    <section className="tan"><div className="band"><h2>What happens next</h2><ol className="steps">{NEXT.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol><p className="fine">Paying claims isn't built in this demo.</p></div></section>
    <section className="close"><h2>Ready to tell us what happened?</h2><div className="acts"><Link className="btn" href="/cover/claims">Report a claim</Link></div></section>
  </Site>;
}
