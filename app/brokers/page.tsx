import Link from "next/link";
import { Lead, Manage, Site } from "@/components/site";
export const metadata = { title: "Brokers: Corgi (unofficial trial demo)" };
export default function Brokers() {
  return <Site>
    <Lead title="Broker portal" art="broker"><p>Quote, issue, endorse and cancel commercial policies for your clients.</p><div className="acts"><Link className="btn" href="/signin?as=broker">Login</Link></div></Lead>
    <section className="band"><Manage title="Policy servicing" rows={[["Quote", "Add the client, select coverage and limits, then email the quote."], ["Issue", "Bind the policy once the client accepts the terms. Prior claims are referred to an underwriter first."], ["Endorse", "Add coverage, change limits or correct an effective date. The premium change shows before you confirm."], ["Cancel", "Unearned premium is returned pro rata, with no cancellation fee."], ["Certificates", "Issue a certificate of insurance to any certificate holder."]]} /></section>
    <section className="sand"><div className="band"><Manage title="Access by role" rows={[["Owner", "All clients and all commission."], ["Agent", "Assigned clients and their own commission."], ["Assistant", "Prepares quotes. Can't issue, endorse or cancel."]]} /></div></section>
  </Site>;
}
