import { ClaimTrack } from "@/components/claim-track";
import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { claim, sendDraft } from "@/app/actions";
import { needPolicy } from "@/lib/load";
import { draftsFor } from "@/lib/ai";
import { listClaims } from "@/lib/sales";
import { today } from "@/lib/services";
import { basisOf, money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Claims({ searchParams }: { searchParams: Promise<any> }) {
  const { me, v } = await needPolicy(), [list, drafts] = await Promise.all([listClaims(v.policy.id), draftsFor(me.customer.id)]), t = today();
  const covers = v.coverages.map((c) => <option key={c.id} value={c.id}>{c.name}, {basisOf(c.product).toLowerCase()} {money(c.insured_value)}{c.ended_on ? `, until ${niceDate(c.ended_on)}` : ""}</option>);
  return <Portal me={me} at="/cover/claims" notice={await searchParams}><Head title="What happened?" sub="We check the day against your cover straight away." />
    {drafts.map((d) => <form key={d.id} action={sendDraft} className="stack sheeted draft"><input type="hidden" name="draftId" value={d.id} /><div><h2>{d.key_name} wrote this for you</h2><p className="sub">It hasn't been sent. Check it and change anything that's wrong.</p></div>
      <label>Cover<select name="coverageId" defaultValue={d.coverage_id}>{covers}</select></label><label>When it happened<input name="on" type="date" required max={t} defaultValue={d.happened_on} /></label>
      <label>What happened<textarea name="what" required maxLength={600} rows={4} defaultValue={d.what} /></label><label>Rough cost (USD)<input name="estimate" required inputMode="decimal" defaultValue={(d.estimate / 100).toLocaleString("en-US")} /></label>
      <label className="tick"><input type="checkbox" name="checked" /><span>I've read this and it's right</span></label><div className="acts left"><Go>Send this claim</Go><button className="btn line" name="do" value="remove" formNoValidate>Remove it</button></div></form>)}
    <form action={claim} className="stack sheeted"><input type="hidden" name="policyId" value={v.policy.id} />
      <label>Which cover is it for?<select name="coverageId">{covers}</select></label>
      <label>When did it happen?<input name="on" type="date" required max={t} defaultValue={t} /></label>
      <label>Tell us what happened<textarea name="what" required maxLength={600} rows={4} /></label>
      <label>Rough cost (USD)<input name="estimate" required inputMode="decimal" placeholder="2,500" /><small>You pay the first $1,000 of a property, vehicle or cyber claim.</small></label><Go>Send my claim</Go></form>
    <section><h2>Your claims</h2>{list.length ? <ul className="claims">{list.map((k) => <ClaimTrack key={k.id} k={k} />)}</ul> : <p className="sub">You haven't made any claims.</p>}</section></Portal>;
}
