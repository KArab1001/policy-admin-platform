import { Head, Portal } from "@/components/portal";
import { Due, Payments, WhyDue } from "@/components/policy-parts";
import { Statement } from "@/components/statement";
import { Go } from "@/components/ui";
import { pay } from "@/app/actions";
import { needPolicy } from "@/lib/load";
import { money } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Billing() {
  const { me, v } = await needPolicy();
  return <Portal me={me} at="/cover/billing"><Head title="Billing" sub="Tap any line to see how we worked it out."><Due cents={v.balance} />{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={v.policy.id} /><Go>{`Pay ${money(v.balance)}`}</Go></form>}</Head>
    <WhyDue v={v} /><section><h2>Statement</h2><Statement ledger={v.ledger} payments={v.payments} links={v.links as any} products={Object.fromEntries(v.coverages.map((c) => [c.id, c.product]))} /></section><section><h2>Payments</h2><Payments list={v.payments} /></section></Portal>;
}
