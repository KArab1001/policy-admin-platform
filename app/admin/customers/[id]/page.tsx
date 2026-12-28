import { redirect } from "next/navigation";
import { Portal } from "@/components/portal";
import { CustomerRecord } from "@/components/customer-record";
import { canSee, requireAdmin } from "@/lib/session";
import { customers, quoteEvents } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const me = await requireAdmin(), { id } = await params, c = (await customers()).find((x) => x.id === id);
  if (!c || !canSee(me, c as any)) redirect("/admin");
  return <Portal me={me} at="/admin" notice={await searchParams}><CustomerRecord me={me} c={c} events={await quoteEvents(id)} /></Portal>;
}
