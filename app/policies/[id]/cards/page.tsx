import Link from "next/link";
import { redirect } from "next/navigation";
import { Print } from "@/components/print";
import { canSee, home, requireMe } from "@/lib/session";
import { getPolicy, today } from "@/lib/services";
import { niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Cards({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe(), v = await getPolicy((await params).id);
  if (!v || !canSee(me, { id: v.policy.customer_id, broker_id: v.policy.broker_id, agent_id: v.policy.agent_id })) redirect(home(me));
  const p = v.policy, t = today(), stop = p.cancelled_on ?? p.end_date, cars = v.coverages.filter((c) => c.product === "auto" && t < (c.ended_on && c.ended_on < stop ? c.ended_on : stop));
  return <main className="sheet"><nav className="noprint"><Link href={me.role === "holder" ? "/cover/documents" : `/policies/${p.id}`}>Back</Link><Print /></nav><h1 className="mid">Vehicle cards</h1>
    {cars.length ? cars.map((c) => <article className="idcard" key={c.id}><header><span className="brand">Poise</span><span>Sample, not valid proof</span></header><h2>{c.name}</h2>
      <dl><div><dt>Insured business</dt><dd>{p.business}</dd></div><div><dt>Policy</dt><dd>{p.number}</dd></div><div><dt>From</dt><dd>{niceDate(c.effective_date)}</dd></div><div><dt>Until</dt><dd>{niceDate(c.ended_on ?? stop)}</dd></div></dl></article>) : <p>There are no vehicles on this policy.</p>}
    <p className="fine">One card for each vehicle. This is an unofficial demo, so don't use these as real insurance cards.</p></main>;
}
