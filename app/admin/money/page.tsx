import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { recordMissing } from "@/app/actions";
import { requireAdmin } from "@/lib/session";
import { moneyCheck } from "@/lib/operations";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function MoneyCheck({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), checks = await moneyCheck(), wrong = checks.filter((c) => c.problem), live = checks.filter((c) => c.checkedWith === "Stripe").length;
  return <Portal me={me} at="/admin/money" notice={await searchParams}><Head title={wrong.length ? `${wrong.length} payment${wrong.length === 1 ? " doesn't" : "s don't"} match` : "Reconciliation"} sub={`Checked just now: ${live} with Stripe, ${checks.length - live} simulated ones against our own records.`} />
    <section><ul className="rows">{[...wrong, ...checks.filter((c) => !c.problem)].map((c) => <li key={c.payment.id}><span><b>{c.payment.direction === "refund" ? "Refund" : "Payment"} {money(c.payment.amount)}, {c.business}</b><small>{c.problem ?? `${niceDate(c.payment.created_at)}, ${c.payment.status}, ${c.checkedWith === "Stripe" ? "checked with Stripe" : "own records only"}`}</small></span>
      {c.fixable ? <form action={recordMissing}><input type="hidden" name="paymentId" value={c.payment.id} /><Go>Record</Go></form> : <span className={`tag ${c.problem ? "failed" : "succeeded"}`}>{c.problem ? "Doesn't match" : "Matches"}</span>}</li>)}</ul></section></Portal>;
}
