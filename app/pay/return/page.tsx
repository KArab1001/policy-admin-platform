import { redirect } from "next/navigation";
import { requireHolder } from "@/lib/session";
import { syncSession, today } from "@/lib/services";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Return({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireHolder(), [x] = await query("select x.id, x.policy_id, p.renews, p.start_date from payments x join policies p on p.id=x.policy_id where x.id=$1 and p.customer_id=$2", [(await searchParams).p ?? "", me.customer.id]);
  if (!x) redirect("/cover");
  let paid = false;
  try { paid = (await syncSession(x.id))?.status === "succeeded"; } catch (e) { console.error(e); }
  const renewal = x.renews && x.start_date > today();
  redirect(`${renewal ? "/cover/renewal" : "/cover"}?ok=${encodeURIComponent(paid ? (renewal ? "Payment received. The next term is confirmed." : "Payment received.") : "Payment processing. Refresh for the latest status.")}`);
}
