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
  return <Portal me={me} at="/cover/billing"><Head title={v.balance > 0 ? `You have ${money(v.balance)} to pay` : v.balance < 0 ? `We owe you ${money(-v.balance)}` : "Nothing to pay"} sub="Every charge, payment and refund. Pick any line to see why.">{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={v.policy.id} /><Go>{`Pay ${money(v.balance)}`}</Go></form>}</Head>
    <WhyDue v={v} /><section><h2>Statement</h2><Statement policy={{ start: v.policy.start_date, end: v.policy.end_date }} ledger={v.ledger} payments={v.payments} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section><section><h2>Payments</h2><Payments list={v.payments} /></section></Portal>;
}
