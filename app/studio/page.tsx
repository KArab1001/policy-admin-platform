import Link from "next/link";
import { redirect } from "next/navigation";
import { Balance, Shell } from "@/components/shell";
import { requireAny } from "@/lib/session";
import { listPolicies } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Studio() {
  const me = await requireAny();
  if (me.role === "broker") redirect("/broker");
  const list = await listPolicies(me.customerId);
  if (list.length === 1) redirect(`/policies/${list[0].id}`);
  if (!list.length) return <Shell me={me}><h1>No policy here</h1><p>The demo data was reset. Choose “Switch role” and pick a studio again.</p></Shell>;
  return <Shell me={me} name={list[0].business}><h1>Your policies</h1><ul className="list">{list.map((p) => <li key={p.id}><Link href={`/policies/${p.id}`}><b>{p.number}</b><Balance cents={p.balance} /></Link></li>)}</ul></Shell>;
}
