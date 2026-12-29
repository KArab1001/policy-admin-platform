import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
export const dynamic = "force-dynamic";
export default async function Documents() {
  const { me, v } = await needPolicy();
  return <Portal me={me} at="/cover/documents"><Head title="Documents" sub={`Policy ${v.policy.number}`} /><section><ul className="links">
    <li><Link href={`/policies/${v.policy.id}/certificate`}><span><b>Certificate of insurance</b><small>Issue to a landlord, lender or client</small></span><span aria-hidden="true">→</span></Link></li>
    {v.policy.status === "active" && v.coverages.some((c) => c.product === "auto" && !c.ended_on) && <li><Link href={`/policies/${v.policy.id}/cards`}><span><b>Auto ID cards</b><small>Proof of insurance to keep in each covered vehicle</small></span><span aria-hidden="true">→</span></Link></li>}
    <li><Link href="/cover/billing"><span><b>Statement</b><small>Every charge, credit, payment and refund</small></span><span aria-hidden="true">→</span></Link></li></ul></section></Portal>;
}
