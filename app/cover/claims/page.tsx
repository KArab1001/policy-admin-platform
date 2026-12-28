import { ClaimTrack } from "@/components/claim-track";
import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { claim } from "@/app/actions";
import { needPolicy } from "@/lib/load";
import { listClaims } from "@/lib/sales";
import { today } from "@/lib/services";
import { basisOf, money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Claims({ searchParams }: { searchParams: Promise<any> }) {
  const { me, v } = await needPolicy(), list = await listClaims(v.policy.id), t = today();
  return <Portal me={me} at="/cover/claims" notice={await searchParams}><Head title="What happened?" sub="We check the day against your cover straight away." />
    <form action={claim} className="stack sheeted"><input type="hidden" name="policyId" value={v.policy.id} />
      <label>Which cover is it for?<select name="coverageId">{v.coverages.map((c) => <option key={c.id} value={c.id}>{c.name}, {basisOf(c.product).toLowerCase()} {money(c.insured_value)}{c.ended_on ? `, until ${niceDate(c.ended_on)}` : ""}</option>)}</select></label>
      <label>When did it happen?<input name="on" type="date" required max={t} defaultValue={t} /></label>
      <label>Tell us what happened<textarea name="what" required maxLength={600} rows={4} /></label>
      <label>Rough cost (USD)<input name="estimate" required inputMode="decimal" placeholder="2,500" /><small>You pay the first $1,000 of a property, vehicle or cyber claim.</small></label><Go>Send my claim</Go></form>
    <section><h2>Your claims</h2>{list.length ? <ul className="claims">{list.map((k) => <ClaimTrack key={k.id} k={k} />)}</ul> : <p className="sub">You haven't made any claims.</p>}</section></Portal>;
}
