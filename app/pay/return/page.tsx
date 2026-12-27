import { redirect } from "next/navigation";
import { requireAny } from "@/lib/session";
import { syncSession } from "@/lib/services";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Return({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireAny();
  const [x] = await query("select p.id, p.policy_id, l.customer_id from payments p join policies l on l.id=p.policy_id where p.id=$1", [(await searchParams).p ?? ""]);
  if (!x || (me.role === "holder" && x.customer_id !== me.customerId)) redirect("/");
  let paid = false;
  try { paid = (await syncSession(x.id))?.status === "succeeded"; } catch (e) { console.error(e); }
  redirect(`/policies/${x.policy_id}?ok=${encodeURIComponent(paid ? "Payment received." : "Your payment is still pending. Refresh in a moment.")}`);
}
