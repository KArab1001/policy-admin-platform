import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { requireAdmin } from "@/lib/session";
import { listClaims } from "@/lib/sales";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Claims() { const me = await requireAdmin(), list = await listClaims();
  return <Portal me={me} at="/admin/claims"><Head title={list.length ? `${list.length} claim${list.length === 1 ? "" : "s"} reported` : "No claims yet"} sub="Every date here was checked against the cover before it was accepted. Paying claims isn't built in this demo." />
    <Table empty="When a customer reports a loss, it shows here." cols={[["Claim"], ["Business"], ["Cover"], ["Happened on"], ["What happened"], ["Rough cost", "r"]]} rows={list.map((k) => [k.number, <Link key="a" href={`/policies/${k.policy_id}`}>{k.business}</Link>, k.cover, niceDate(k.happened_on), k.what, money(k.estimate)])} /></Portal>; }
