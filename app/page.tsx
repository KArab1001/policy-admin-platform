import Link from "next/link";
import { Covers } from "@/components/play";
import { Lead, Manage, Site } from "@/components/site";
import { Photo } from "@/components/photo";
export default function Home() {
  return (
    <Site>
      <Lead title="Commercial insurance for your business" photo="Retail shop" film><p>Property, general liability, commercial auto, workers&rsquo; compensation and cyber, on one policy.</p><div className="acts"><Link className="btn" href="/get-started">Quote</Link></div></Lead>
      <section className="band rise"><h2>What you can cover</h2><Covers /></section>
      <section className="band rise"><Manage title="Manage your policy online" rows={[["Certificates", "Issue a certificate of insurance and share a link that's always current."], ["Changes", "Add coverage, change limits or correct an effective date mid-term."], ["Billing", "See every charge, credit and refund with its calculation."], ["Claims", "File a claim and track it through to a decision."]]} /></section>
      <section className="band rise"><div className="billboard short"><Photo name="team" w={1600} h={900} decorative /><article><h2>For brokers</h2><p>Quote, issue and service your clients&rsquo; policies in one place.</p><div className="acts"><Link className="btn" href="/brokers">Brokers</Link></div></article></div></section>
    </Site>
  );
}
