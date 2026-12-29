import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { Go } from "@/components/ui";
import { moveClaim } from "@/app/actions";
import { ClaimPhotos } from "@/components/claim-track";
import { requireAdmin, visiting } from "@/lib/session";
import { listClaims } from "@/lib/sales";
import { money, niceDate, plural } from "@/lib/pricing";
export const dynamic = "force-dynamic";
const Move = ({ id, to, children, line }: { id: string; to: string; children: string; line?: boolean }) => <form action={moveClaim}><input type="hidden" name="claimId" value={id} /><input type="hidden" name="to" value={to} /><Go className={line ? "btn line" : "btn"}>{children}</Go></form>;
export default async function Claims({ searchParams }: { searchParams: Promise<any> }) { const me = await requireAdmin(), list = await listClaims();
  return <Portal me={me} at="/admin/claims" notice={await searchParams}><Head title={"Claims"} sub="Dates of loss are checked against coverage. Claim payments aren't part of this demo." />
    <section><Table empty="No claims filed." cols={[["Claim"], ["Business"], ["Coverage"], ["Date of loss"], ["Description"], ["Estimated loss", "r"], ["Decision"]]} rows={list.map((k) => [<span key="n" className="keep">{k.number}</span>, <Link key="a" href={`/policies/${k.policy_id}`}>{k.business}</Link>, k.cover, <span key="d" className="keep">{niceDate(k.happened_on)}</span>, <span key="w">{k.what}{k.photos.length > 0 && (visiting(me) ? <small className="under">{plural(k.photos.length, "photo")}, hidden from visitors</small> : <ClaimPhotos k={k} />)}</span>, money(k.estimate), k.status === "New" ? <Move key="m" id={k.id} to="Reviewing">Review</Move> : k.status === "Reviewing" ? <div key="m" className="acts left"><Move id={k.id} to="Approved">Approve</Move><Move id={k.id} to="Declined" line>Decline</Move></div> : k.status])} /></section></Portal>; }
