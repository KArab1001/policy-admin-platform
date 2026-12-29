import { Ask } from "@/components/ask";
import { Portal } from "@/components/portal";
import { blockedIn } from "@/lib/market";
import { liveList } from "@/lib/prices";
import { STATES } from "@/lib/quote";
import { today } from "@/lib/services";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function New() {
  const me = await requireBroker(), u = me.user;
  const blocked = Object.fromEntries(await Promise.all(Object.keys(STATES).map(async (s) => [s, await blockedIn(s)] as const)));
  return <Portal me={me} at="/broker/new"><Ask trade="" list={await liveList()} today={today()} blocked={blocked} client={{ share: u.role === "assistant" ? null : u.commission_bps }} /></Portal>;
}
