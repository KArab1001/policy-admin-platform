import { Portal } from "@/components/portal";
import { Renewal } from "@/components/renewal";
import { needPolicy } from "@/lib/load";
import { query } from "@/lib/db";
import { syncPending } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<any> }) {
  const { me, v } = await needPolicy();
  // Someone who closed the tab after paying still finds the renewal in place.
  for (const x of await query("select id from policies where renews=$1 and status in ('pending','active')", [v.policy.id])) await syncPending(x.id);
  return <Portal me={me} at="/cover/renewal" notice={await searchParams}><Renewal me={me} v={v} /></Portal>;
}
