import Link from "next/link";
import { Finale, Lead, Manage, Site } from "@/components/site";
export const metadata = { title: "Brokers: Corgi (unofficial trial demo)" };
export default function Brokers() {
  return <Site>
    <Lead title="Manage your book in one place" photo="Professional office" film><p>Quote, issue, endorse and cancel policies for your clients. Commission is 10% of collected premium.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Login</Link></div></Lead>
    <section className="band rise"><Manage title="What you can do" rows={[["Quote", "Select a client or add a new one, choose coverage, and email the quote."], ["Issue", "Bind the policy once your client accepts the terms. Prior claims go to an underwriter first."], ["Endorse", "Add coverage, change limits or correct an effective date. The premium change is shown before you save."], ["Cancel", "Unearned premium is returned pro rata, with no cancellation fee."]]} /></section>
    <section className="sand"><div className="band rise"><Manage title="Roles" rows={[["Owner", "Views every client and all commission."], ["Agent", "Views assigned clients and their own commission."], ["Assistant", "Prepares quotes. Can't issue, endorse or cancel."]]} /></div></section>
    <Finale title="Explore the broker portal" text="Sample broker accounts are available. No password." photo="team"><Link className="btn" href="/signin?as=broker">Login</Link></Finale>
  </Site>;
}
