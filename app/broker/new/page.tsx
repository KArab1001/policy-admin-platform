import { Ask, type Client } from "@/components/ask";
import { Portal } from "@/components/portal";
import { blockedIn } from "@/lib/market";
import { liveList } from "@/lib/prices";
import { STATES } from "@/lib/quote";
import { customers, type Quote } from "@/lib/sales";
import { today } from "@/lib/services";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function New({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const me = await requireBroker(), u = me.user, sp = await searchParams;
  const [blocked, list, mine] = await Promise.all([Promise.all(Object.keys(STATES).map(async (s) => [s, await blockedIn(s)] as const)), liveList(), customers({ brokerId: u.broker_id, agentId: u.role === "agent" ? u.id : undefined })]);
  // A client with a policy changes that one instead of buying a second.
  const clients: Client[] = mine.filter((c) => !c.policies.length).map((c) => { const a = (c.quotes as Quote[]).map((q) => q.answers).findLast((x) => x.street) ?? {}; return { id: c.id, business: c.business, owner: c.owner, email: c.email, trade: c.trade, street: a.street ?? "", city: a.city ?? "", state: a.state ?? "CA", zip: a.zip ?? "" }; });
  return <Portal me={me} at="/broker"><Ask trade="" need={[]} list={list} today={today()} blocked={Object.fromEntries(blocked)} client={{ share: u.role === "assistant" ? null : u.commission_bps, clients, chosen: clients.some((c) => c.id === sp.client) ? sp.client : undefined }} /></Portal>;
}
