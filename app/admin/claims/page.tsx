import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { Go } from "@/components/ui";
import { moveClaim } from "@/app/actions";
import { requireAdmin } from "@/lib/session";
import { listClaims } from "@/lib/sales";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
const Move = ({ id, to, children, line }: { id: string; to: string; children: string; line?: boolean }) => <form action={moveClaim}><input type="hidden" name="claimId" value={id} /><input type="hidden" name="to" value={to} /><Go className={line ? "btn line" : "btn"}>{children}</Go></form>;
export default async function Claims({ searchParams }: { searchParams: Promise<any> }) { const me = await requireAdmin(), list = await listClaims();
  return <Portal me={me} at="/admin/claims" notice={await searchParams}><Head title={list.length ? `${list.length} claim${list.length === 1 ? "" : "s"} reported` : "No claims yet"} sub="Every date here was checked against the cover before it was accepted. Paying claims isn't built in this demo." />
    <section><Table empty="When a customer reports a loss, it shows here." cols={[["Claim"], ["Business"], ["Cover"], ["Happened on"], ["What happened"], ["Rough cost", "r"], ["Decision"]]} rows={list.map((k) => [k.number, <Link key="a" href={`/policies/${k.policy_id}`}>{k.business}</Link>, k.cover, niceDate(k.happened_on), k.what, money(k.estimate), k.status === "New" ? <Move key="m" id={k.id} to="Reviewing">Start looking</Move> : k.status === "Reviewing" ? <div key="m" className="acts left"><Move id={k.id} to="Approved">Approve</Move><Move id={k.id} to="Declined" line>Decline</Move></div> : k.status])} /></section></Portal>; }
