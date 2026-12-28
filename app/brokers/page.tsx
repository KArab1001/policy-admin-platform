import Link from "next/link";
import { Lead, Site } from "@/components/site";
export const metadata = { title: "For brokers: Corgi (unofficial trial demo)" };
const STEPS = [
  ["Quote", "Answer 3 steps for your client, or email them a link to finish it."],
  ["Issue", "Put the policy in force. Anything with a past claim goes to an underwriter first."],
  ["Bill", "Email a payment link. The client pays from their own account."],
  ["Prove it", "Make a certificate with the landlord's or lender's name on it."],
  ["Change it", "Add, raise, lower or remove cover during the year. You see the difference first."],
  ["Cancel", "Pick the last day. Unused days go back to the client, with no fee."],
];
const ROLES = [["Owner", "Sees every client and all the commission."], ["Agent", "Sees their own clients and their own commission."], ["Assistant", "Prepares quotes for anyone. Can't issue, change or cancel."]];
export default function Brokers() {
  return <Site>
    <Lead title="Commercial insurance," more="from quote to certificate."><p>One place for each client: quotes, the policy, every change, the bill and the certificate.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Broker login</Link><Link className="btn line" href="/insurance">See the five kinds</Link></div></Lead>
    <section className="band flush"><ol className="steps six">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
    <section className="tan"><div className="band"><h2>Everyone sees what their job needs</h2><ol className="steps plain">{ROLES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></div></section>
    <section className="close"><h2>Manage every client in one place</h2><p className="sub">Brokers join by invitation. This demo has sample accounts you can open.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Broker login</Link></div></section>
  </Site>;
}
