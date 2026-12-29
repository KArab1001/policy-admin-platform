import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal, Table } from "@/components/portal";
import { usd } from "@/lib/pricing";
import { requireBroker } from "@/lib/session";
import { customers } from "@/lib/sales";
export const dynamic = "force-dynamic";
/** What the broker has earned, client by client. Assistants don't see it. */
export default async function Commission() {
  const me = await requireBroker(), u = me.user, own = u.role === "agent";
  if (u.role === "assistant") redirect("/broker");
  const list = await customers({ brokerId: u.broker_id, agentId: own ? u.id : undefined }), cut = (c: number) => Math.round((c * u.commission_bps) / 10000), paid = list.filter((c) => c.collected > 0), rate = `${u.commission_bps / 100}%`;
  const got = paid.reduce((n, c) => n + c.collected, 0), open = list.reduce((n, c) => n + c.waiting, 0);
  return <Portal me={me} at="/broker/commission"><Head title="Commission" sub={`${rate} of premium collected from ${own ? "your" : "the agency's"} clients, less refunds.`} />
    <dl className="facts"><div><dt>Commission earned</dt><dd>{usd(cut(got))}</dd><small>On {usd(got)} collected</small></div><div><dt>On open quotes</dt><dd>{usd(cut(open))}</dd><small>If {usd(open)} quoted is issued and paid</small></div></dl>
    <section><h2>By client</h2><Table empty="No premium collected yet." cols={[["Client"], ...(own ? [] : [["Agent"] as [string]]), ["Premium collected", "r"], ["Rate", "r"], ["Commission", "r"]]} rows={paid.map((c) => [<Link key="a" href={`/broker/clients/${c.id}`}>{c.business}</Link>, ...(own ? [] : [c.agent]), usd(c.collected), rate, usd(cut(c.collected))])} /></section></Portal>;
}
