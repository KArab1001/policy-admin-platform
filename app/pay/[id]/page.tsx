import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { Go } from "@/components/forms";
import { simulate } from "@/app/actions";
import { requireAny } from "@/lib/session";
import { getPolicy } from "@/lib/services";
import { query } from "@/lib/db";
import { money } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Pay({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAny();
  const [x] = await query("select * from payments where id=$1", [(await params).id]);
  const v = x && (await getPolicy(x.policy_id));
  if (!v || (me.role === "holder" && v.policy.customer_id !== me.customerId)) redirect("/");
  if (x.provider !== "simulated" || x.status === "succeeded" || x.status === "expired") redirect(`/policies/${x.policy_id}`);
  return <Shell me={me} name={v.policy.business}><section className="card narrow"><h1>Pay {money(x.amount)}</h1>
    <p>Stripe isn't connected yet, so this checkout is simulated. Choose what the card does.</p>
    <form action={simulate} className="choices"><input type="hidden" name="paymentId" value={x.id} /><input type="hidden" name="result" value="succeeded" /><Go>Card accepted</Go></form>
    <form action={simulate} className="choices"><input type="hidden" name="paymentId" value={x.id} /><input type="hidden" name="result" value="failed" /><Go className="btn ghost">Card declined</Go></form>
  </section></Shell>;
}
