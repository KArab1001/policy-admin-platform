import { Head, Portal, Table } from "@/components/portal";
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
    <form action={claim} className="stack narrow"><input type="hidden" name="policyId" value={v.policy.id} />
      <label>Which cover is it for?<select name="coverageId">{v.coverages.map((c) => <option key={c.id} value={c.id}>{c.name}, {basisOf(c.product).toLowerCase()} {money(c.insured_value)}{c.ended_on ? `, until ${niceDate(c.ended_on)}` : ""}</option>)}</select></label>
      <label>When did it happen?<input name="on" type="date" required max={t} defaultValue={t} /></label>
      <label>Tell us what happened<textarea name="what" required maxLength={600} rows={4} /></label>
      <label>Rough cost (USD)<input name="estimate" required inputMode="decimal" placeholder="2,500" /><small>You pay the first $1,000 of a property, vehicle or cyber claim.</small></label><Go>Send my claim</Go></form>
    <section><h2>Your claims</h2><Table cols={[["Claim"], ["Cover"], ["Happened on"], ["Rough cost", "r"], ["Status"]]} rows={list.map((k) => [k.number, k.cover, niceDate(k.happened_on), money(k.estimate), k.status])} empty="You haven't made any claims." /></section></Portal>;
}
