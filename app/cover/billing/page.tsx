import { Head, Portal } from "@/components/portal";
import { Payments, WhyDue } from "@/components/policy-parts";
import { Statement } from "@/components/statement";
import { Go } from "@/components/ui";
import { pay } from "@/app/actions";
import { needPolicy } from "@/lib/load";
import { money } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Billing() {
  const { me, v } = await needPolicy();
  return <Portal me={me} at="/cover/billing"><Head title={v.balance > 0 ? `${money(v.balance)} due` : v.balance < 0 ? `${money(-v.balance)} refund due` : "No balance due"} sub="Every charge, credit, payment and refund on this policy.">{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={v.policy.id} /><Go>Pay</Go></form>}</Head>
    <WhyDue v={v} /><section><h2>Statement</h2><p className="sub">Select a line for its calculation.</p><Statement policy={{ start: v.policy.start_date, end: v.policy.end_date }} ledger={v.ledger} payments={v.payments} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section><section><h2>Payments</h2><Payments list={v.payments} /></section></Portal>;
}
