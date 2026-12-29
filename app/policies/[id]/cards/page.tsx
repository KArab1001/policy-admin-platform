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
  return <main className="sheet"><nav className="noprint"><Link href={me.role === "holder" ? "/cover/documents" : `/policies/${p.id}`}>Back</Link><Print /></nav><h1 className="mid">Auto ID cards</h1>
    {cars.length ? cars.map((c) => <article className="idcard" key={c.id}><header><span className="brand">Corgi</span><span>Sample, not valid proof</span></header><h2>{c.name}</h2>
      <dl><div><dt>Insured business</dt><dd>{p.business}</dd></div><div><dt>Policy</dt><dd>{p.number}</dd></div><div><dt>Effective</dt><dd>{niceDate(c.effective_date)}</dd></div><div><dt>Expires</dt><dd>{niceDate(c.ended_on ?? stop)}</dd></div></dl></article>) : <p>No vehicles are scheduled on this policy.</p>}
    <p className="fine">Keep one in each covered vehicle as proof of insurance. This is an unofficial demo, so these aren't valid cards.</p></main>;
}
