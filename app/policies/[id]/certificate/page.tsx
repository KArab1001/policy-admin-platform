import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Copy } from "@/components/copy";
import { certCode } from "@/lib/share";
import { Print } from "@/components/print";
import { canSee, home, requireMe } from "@/lib/session";
import { getPolicy, today } from "@/lib/services";
import { getBrokerUser } from "@/lib/sales";
import { basisOf, money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Certificate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ holder?: string }> }) {
  const me = await requireMe(), v = await getPolicy((await params).id);
  if (!v || !canSee(me, { id: v.policy.customer_id, broker_id: v.policy.broker_id, agent_id: v.policy.agent_id }) || !["active", "cancelled"].includes(v.policy.status)) redirect(home(me));
  const asked = (await searchParams).holder, holder = typeof asked === "string" ? asked.trim().slice(0, 160) : "";
  const p = v.policy, agent = p.agent_id ? await getBrokerUser(p.agent_id) : null, stop = p.cancelled_on ?? p.end_date;
  const back = me.role === "holder" ? "/cover/documents" : `/policies/${p.id}`, unpaid = !v.payments.some((x) => x.direction === "payment" && x.status === "succeeded");
  const h = await headers(), url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/verify/${certCode(p.id, holder)}`;
  return <main className="sheet"><nav className="noprint"><Link href={back}>Back</Link><Print /></nav>
    {unpaid ? <p className="note bad">The first payment hasn't arrived, so there's no certificate yet.</p> :
    <><form className="certfor noprint"><label>Who is it for?<input name="holder" maxLength={160} defaultValue={holder} placeholder="Harbor Properties, 5 Bay Street" /></label><button className="btn line">Put it on the certificate</button></form>
    <div className="noprint"><Copy url={url} /><p className="fine">Send this instead of a PDF. It shows whether the cover is in force on the day they open it. Anyone with the link can see it.</p></div>
    <article className="cert"><header><h1 className="mid">Certificate of insurance</h1><span>Made {niceDate(today())}</span></header>
      <p>This shows the cover {p.business} has on the date it was made. It doesn't change the policy.{p.status === "cancelled" && <b> This policy was cancelled.</b>}</p>
      <dl className="lines">{holder && <div><dt>Certificate holder</dt><dd>{holder}</dd></div>}<div><dt>Insured business</dt><dd>{p.business}{p.address && <small>{p.address}</small>}</dd></div><div><dt>Policy</dt><dd>{p.number}</dd></div>{v.coverages.filter((c) => !c.ended_on || (c.ended_on > today() && c.ended_on > c.effective_date)).map((c) => <div key={c.id}><dt>{c.name}<small>{niceDate(c.effective_date)} to {niceDate(c.ended_on && c.ended_on < stop ? c.ended_on : stop)}, {basisOf(c.product).toLowerCase()}</small></dt><dd>{money(c.insured_value)}</dd></div>)}<div><dt>They pay first on property, vehicle and cyber claims</dt><dd>$1,000.00</dd></div>{agent && <div><dt>Broker</dt><dd>{agent.broker}</dd></div>}</dl>
      <p className="fine">Unofficial sample for a work trial. Not issued by a real insurer. This isn't real insurance. A real one would use the standard ACORD form.</p></article></>}</main>;
}
