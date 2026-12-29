import Link from "next/link";
import { Lead, Manage, Site } from "@/components/site";
export const metadata = { title: "Claims: Corgi (unofficial trial demo)" };
export default function Claims() {
  return <Site>
    <Lead title="File a claim" art="claim"><p>Log in to report a loss under your policy. In an emergency, call 911 first.</p><div className="acts"><Link className="btn" href="/signin?to=claims">Start</Link></div></Lead>
    <section className="band"><Manage title="Information required" rows={[["Coverage", "The coverage the loss falls under."], ["Date of loss", "Must be within the policy term."], ["Description", "What happened and what was damaged."], ["Estimated loss", "An approximate amount is accepted."]]} /></section>
    <section className="sand"><div className="band"><Manage title="Claim status" rows={[["Reported", "The claim is logged and assigned a number."], ["In review", "An adjuster reviews the loss against the policy."], ["Decided", "The decision is posted under Claims. A $1,000 deductible applies to property, commercial auto and cyber. Claim payments aren't part of this demo."]]} /></div></section>
  </Site>;
}
