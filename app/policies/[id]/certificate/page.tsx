import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { issueCertificate } from "@/app/actions";
import { Copy } from "@/components/copy";
import { Head, Portal, Table } from "@/components/portal";
import { Print } from "@/components/print";
import { Go } from "@/components/ui";
import { certCode } from "@/lib/share";
import { canChange, canSee, book, home, requireMe } from "@/lib/session";
import { ISSUED, getPolicy, today } from "@/lib/services";
import { getBrokerUser } from "@/lib/sales";
import { basisOf, money, usd, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
/** The register of certificates on a policy. `?holder=` opens one of them, ready to print or share. */
export default async function Certificate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ holder?: string; ok?: string; error?: string }> }) {
  const me = await requireMe(), sp = await searchParams, v = await getPolicy((await params).id);
  if (!v || !canSee(me, { id: v.policy.customer_id, broker_id: v.policy.broker_id, agent_id: v.policy.agent_id }) || !["active", "cancelled"].includes(v.policy.status)) redirect(home(me));
  const p = v.policy, here = `/policies/${p.id}/certificate`, unpaid = !v.payments.some((x) => x.direction === "payment" && x.status === "succeeded");
  const issued = v.events.filter((e) => e.title === ISSUED), one = typeof sp.holder === "string" ? issued.find((e) => e.detail === sp.holder) : undefined;
  if (!one || unpaid) return <Portal me={me} at={me.role === "holder" ? "/cover/documents" : book(me)} notice={sp}>
    <Link className="up" href={me.role === "holder" ? "/cover" : `/policies/${p.id}`}>Policy</Link>
    <Head title="Certificates of insurance" sub={`Proof of coverage under policy ${p.number}, issued to a third party such as a landlord, lender or client.`} />
    {unpaid ? <p className="note plain">Certificates are available once the first payment clears.</p> : p.status === "active" && canChange(me) &&
      <section><h2>New certificate</h2><form action={issueCertificate} className="certfor"><input type="hidden" name="policyId" value={p.id} /><label>Certificate holder, name and address<input name="holder" required maxLength={160} placeholder="Harbor Properties, 5 Bay Street, Oakland, CA 94607" /></label><Go>Issue</Go></form></section>}
    {!unpaid && <section><h2>Issued certificates</h2><Table empty="No certificates issued." cols={[["Certificate holder"], ["Issued"], ["Issued by"]]} rows={issued.map((e) => [<Link key="h" href={`${here}?holder=${encodeURIComponent(e.detail)}`}>{e.detail}</Link>, niceDate(e.created_at), e.actor])} /></section>}</Portal>;
  const agent = p.agent_id ? await getBrokerUser(p.agent_id) : null, stop = p.cancelled_on ?? p.end_date;
  const h = await headers(), url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/verify/${certCode(p.id, one.detail)}`;
  return <Portal me={me} at={me.role === "holder" ? "/cover/documents" : book(me)}><Link className="up" href={here}>Certificates</Link>
    <Head title="Certificate" sub={`Issued to ${one.detail}.`}><Print /></Head>
    <section className="noprint"><Copy url={url} label="Link for the certificate holder" /><p className="fine">The link always shows current coverage. Anyone with it can view this certificate.</p></section>
    <article className="cert"><header><h2>Certificate of insurance</h2><span>Issued {niceDate(one.created_at)}</span></header>
      <p>Coverage as of {niceDate(today())}. This certificate is for information only and doesn't amend the policy.{p.status === "cancelled" && <b> This policy was canceled.</b>}</p>
      <dl className="lines"><div><dt>Certificate holder</dt><dd>{one.detail}</dd></div><div><dt>Named insured</dt><dd>{p.business}{p.address && <small>{p.address}</small>}</dd></div><div><dt>Policy</dt><dd>{p.number}</dd></div>{v.coverages.filter((c) => !c.ended_on || (c.ended_on > today() && c.ended_on > c.effective_date)).map((c) => <div key={c.id}><dt>{c.name}<small>{niceDate(c.effective_date)} to {niceDate(c.ended_on && c.ended_on < stop ? c.ended_on : stop)}, {basisOf(c.product).toLowerCase()}</small></dt><dd>{usd(c.insured_value)}</dd></div>)}<div><dt>Deductible, property, auto and cyber</dt><dd>$1,000</dd></div>{agent && <div><dt>Broker</dt><dd>{agent.broker}</dd></div>}</dl>
      <p className="fine">Unofficial sample for a work trial, not real insurance. A real certificate uses the ACORD 25 form.</p></article></Portal>;
}
