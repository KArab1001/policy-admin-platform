import { redirect } from "next/navigation";
import { requireHolder } from "@/lib/session";
import { syncSession } from "@/lib/services";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Return({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireHolder(), [x] = await query("select x.id, x.policy_id from payments x join policies p on p.id=x.policy_id where x.id=$1 and p.customer_id=$2", [(await searchParams).p ?? "", me.customer.id]);
  if (!x) redirect("/cover");
  let paid = false;
  try { paid = (await syncSession(x.id))?.status === "succeeded"; } catch (e) { console.error(e); }
  redirect(`/cover?ok=${encodeURIComponent(paid ? "Payment received." : "Your payment is still on its way. Refresh in a moment.")}`);
}
