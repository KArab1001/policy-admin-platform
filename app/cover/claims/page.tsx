import Link from "next/link";
import { ClaimTrack } from "@/components/claim-track";
import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { claim, sendDraft } from "@/app/actions";
import { needPolicy } from "@/lib/load";
import { draftsFor } from "@/lib/ai";
import { listClaims } from "@/lib/sales";
import { today } from "@/lib/services";
import { basisOf, money, usd, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Claims({ searchParams }: { searchParams: Promise<any> }) {
  const q = await searchParams, { me, v, others, current } = await needPolicy(q.policy), [list, drafts] = await Promise.all([listClaims(undefined, me.customer.id), draftsFor(me.customer.id)]), t = today();
  const covers = v.coverages.map((c) => <option key={c.id} value={c.id}>{c.name}, {basisOf(c.product).toLowerCase()} {usd(c.insured_value)}{c.ended_on ? `, until ${niceDate(c.ended_on)}` : ""}</option>);
  return <Portal me={me} at="/cover/claims" notice={q}><Head title="Claims" sub={`Report a loss under ${v.policy.number}, ${niceDate(v.policy.start_date)} to ${niceDate(v.policy.cancelled_on ?? v.policy.end_date)}.`} />
    {others.length > 0 && <p className="sub">Losses during another policy term: {others.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link href={`/cover/claims?policy=${x.id}`}>{x.number}</Link></span>)}</p>}
    {current && drafts.map((d) => <form key={d.id} action={sendDraft} className="stack sheeted draft"><input type="hidden" name="draftId" value={d.id} /><div><h2>Draft claim from {d.key_name}</h2><p className="sub">Not submitted. Review and correct it before you submit.</p></div>
      <label>Coverage<select name="coverageId" defaultValue={d.coverage_id}>{covers}</select></label><label>Date of loss<input name="on" type="date" required max={t} defaultValue={d.happened_on} /></label>
      <label>Description of loss<textarea name="what" required maxLength={600} rows={4} defaultValue={d.what} /></label><label>Estimated loss (USD)<input name="estimate" required inputMode="decimal" defaultValue={(d.estimate / 100).toLocaleString("en-US")} /></label>
      <label className="tick"><input type="checkbox" name="checked" /><span>I've reviewed this claim and it's accurate</span></label><div className="acts left"><Go>Submit</Go><button className="btn line" name="do" value="remove" formNoValidate>Delete</button></div></form>)}
    <form action={claim} className="stack sheeted"><input type="hidden" name="policyId" value={v.policy.id} /><h2>New claim</h2>
      <label>Coverage<select name="coverageId">{covers}</select></label>
      <label>Date of loss<input name="on" type="date" required max={t} defaultValue={t} /></label>
      <label>Description of loss<textarea name="what" required maxLength={600} rows={4} /></label>
      <label>Estimated loss (USD)<input name="estimate" required inputMode="decimal" placeholder="2,500" /><small>A $1,000 deductible applies to property, commercial auto and cyber.</small></label><Go>Submit</Go></form>
    <section><h2>Filed claims</h2>{list.length ? <ul className="claims">{list.map((k) => <ClaimTrack key={k.id} k={k} />)}</ul> : <p className="empty">No claims filed.</p>}</section></Portal>;
}
