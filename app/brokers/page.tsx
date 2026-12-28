import Link from "next/link";
import { Lead, Site } from "@/components/site";
export const metadata = { title: "For brokers: Poise (trial demo)" };
const STEPS = [
  ["Quote", "3 steps, or email them a link."],
  ["Issue", "Cover starts at once. Past claims are checked first."],
  ["Bill", "Email a payment link."],
  ["Prove it", "Certificates with any name on."],
  ["Change it", "See the difference first."],
  ["Cancel", "Unused days go back. No fee."],
];
const ROLES = [["Owner", "All clients. All commission."], ["Agent", "Their clients. Their commission."], ["Assistant", "Prepares quotes only."]];
export default function Brokers() {
  return <Site>
    <Lead title="Quote, issue and bill" more="from one client record"><p>You earn 10% of what each client pays.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Broker login</Link><Link className="btn line" href="/insurance">What we cover</Link></div></Lead>
    <section className="band flush"><ol className="steps six">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
    <section className="tan"><div className="band"><h2>The right access for everyone</h2><ol className="steps plain">{ROLES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></div></section>
    <section className="finale"><h2>Open a sample broker account</h2><div className="acts"><Link className="btn" href="/signin?as=broker">Broker login</Link></div></section>
  </Site>;
}
