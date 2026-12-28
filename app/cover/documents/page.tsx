import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
export const dynamic = "force-dynamic";
export default async function Documents() {
  const { me, v } = await needPolicy();
  return <Portal me={me} at="/cover/documents"><Head title="Documents" sub="Always up to date with your policy." /><ul className="links">
    <li><Link href={`/policies/${v.policy.id}/certificate`}><span><b>Certificate of insurance</b><small>For a landlord or lender who asks for proof</small></span><span aria-hidden="true">→</span></Link></li>
    <li><Link href="/cover/billing"><span><b>Statement</b><small>Every charge, payment and correction</small></span><span aria-hidden="true">→</span></Link></li></ul></Portal>;
}
