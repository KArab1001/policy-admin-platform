import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { Go } from "@/components/ui";
import { simulate } from "@/app/actions";
import { requireHolder } from "@/lib/session";
import { query } from "@/lib/db";
import { money } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Pay({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireHolder(), [x] = await query("select x.* from payments x join policies p on p.id=x.policy_id where x.id=$1 and p.customer_id=$2", [(await params).id, me.customer.id]);
  if (!x || x.provider !== "simulated" || x.status === "succeeded" || x.status === "expired") redirect("/cover");
  return <main className="sheet"><Brand /><article className="cert"><h1 className="mid">Pay {money(x.amount)}</h1><p>Stripe isn't connected, so this checkout is simulated. Select a result.</p>
    {(["succeeded", "failed"] as const).map((r) => <form action={simulate} key={r}><input type="hidden" name="paymentId" value={x.id} /><input type="hidden" name="result" value={r} /><Go className={r === "succeeded" ? "btn" : "btn line"}>{r === "succeeded" ? "Approve" : "Decline"}</Go></form>)}</article></main>;
}
