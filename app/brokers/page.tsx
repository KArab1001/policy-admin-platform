import Link from "next/link";
import { Finale, Lead, Site } from "@/components/site";
import { BrokerDay, Earn } from "@/components/try";
export const metadata = { title: "For brokers: Corgi (unofficial trial demo)" };
const ROLES = [["Owner", "Sees every client and all the commission."], ["Agent", "Sees their own clients and their own commission."], ["Assistant", "Prepares quotes. Can't issue, change or cancel."]];
export default function Brokers() {
  return <Site>
    <Lead title="Look after every client in one place" photo="Professional office" film><p>You earn 10% of what each client pays.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Broker login</Link><Link className="btn line" href="/insurance">What we cover</Link></div></Lead>
    <section className="band rise"><h2>Follow one client</h2><BrokerDay /><p className="fine mid">Sample client and amounts.</p></section>
    <section className="sand"><div className="band split2 rise"><div><h2>What could you earn?</h2><p>You're paid when your client pays. If they cancel, your share of the refund comes off.</p></div><Earn /></div></section>
    <section className="band rise"><div className="beside"><h2>Your team sees what they need</h2><dl>{ROLES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div></section>
    <Finale title="Have a look around" text="Open a sample broker account. No password." photo="liability"><Link className="btn" href="/signin?as=broker">Broker login</Link></Finale>
  </Site>;
}
