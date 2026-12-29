import { Head, Portal, Table } from "@/components/portal";
import { Go } from "@/components/ui";
import { recordMissing } from "@/app/actions";
import { requireAdmin } from "@/lib/session";
import { moneyCheck } from "@/lib/operations";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function MoneyCheck({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), checks = await moneyCheck(), wrong = checks.filter((c) => c.problem), live = checks.filter((c) => c.checkedWith === "Stripe").length;
  return <Portal me={me} at="/admin/money" notice={await searchParams}><Head title={wrong.length ? `${wrong.length} payment${wrong.length === 1 ? " doesn't" : "s don't"} match` : "Reconciliation"} sub={`Checked just now: ${live} with Stripe, ${checks.length - live} simulated ones against our own records.`} />
    <section><Table empty="No payments yet." cols={[["Type"], ["Account"], ["Date"], ["Payment status"], ["Checked against"], ["Amount", "r"], ["Result"]]} rows={[...wrong, ...checks.filter((c) => !c.problem)].map((c) => [c.payment.direction === "refund" ? "Refund" : "Payment", c.business, niceDate(c.payment.created_at), c.payment.status[0].toUpperCase() + c.payment.status.slice(1), c.checkedWith === "Stripe" ? "Stripe" : "Own records", money(c.payment.amount),
      <div key="r" className="acts"><span className={`tag ${c.problem ? "failed" : "succeeded"}`}>{c.problem ? "Doesn't match" : "Matches"}</span>{c.problem && <small>{c.problem}</small>}{c.fixable && <form action={recordMissing}><input type="hidden" name="paymentId" value={c.payment.id} /><Go className="btn line">Record</Go></form>}</div>])} /></section></Portal>;
}
