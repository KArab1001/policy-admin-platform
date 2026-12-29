import Link from "next/link";
import { Lead, Manage, Site } from "@/components/site";
export const metadata = { title: "Claims: Corgi (unofficial trial demo)" };
export default function Claims() {
  return <Site>
    <Lead title="File a claim" photo="phone"><p>Log in to report a loss. If someone is hurt or in danger, call 911 first.</p><div className="acts"><Link className="btn" href="/cover/claims">Start</Link></div></Lead>
    <section className="band rise"><Manage title="What you'll need" rows={[["Coverage", "The coverage the loss falls under."], ["Date of loss", "The day it happened. It has to fall within the policy term."], ["Description", "What happened, in a few sentences."], ["Estimate", "The approximate cost of the loss."]]} /></section>
    <section className="sand"><div className="band rise"><Manage title="What happens next" rows={[["Reported", "The claim is logged and given a number."], ["In review", "An adjuster reviews the loss against your policy."], ["Decided", "You see the decision under Claims. A $1,000 deductible applies to property, auto and cyber."]]} /><p className="fine">This demo records claim decisions. It doesn&rsquo;t pay claims.</p></div></section>
  </Site>;
}
