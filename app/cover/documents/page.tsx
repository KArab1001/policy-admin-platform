import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
export const dynamic = "force-dynamic";
export default async function Documents() {
  const { me, v } = await needPolicy();
  return <Portal me={me} at="/cover/documents"><Head title="Documents" sub="Always up to date with your policy." /><ul className="links">
    <li><Link href={`/policies/${v.policy.id}/certificate`}><span><b>Certificate of insurance</b><small>Print it, or send a live link that's always up to date</small></span><span aria-hidden="true">→</span></Link></li>
    {v.coverages.some((c) => c.product === "auto") && <li><Link href={`/policies/${v.policy.id}/cards`}><span><b>Vehicle cards</b><small>One for each vehicle, to keep in the cab</small></span><span aria-hidden="true">→</span></Link></li>}
    <li><Link href="/cover/billing"><span><b>Statement</b><small>Every charge, payment and correction</small></span><span aria-hidden="true">→</span></Link></li></ul></Portal>;
}
