import { Ask } from "@/components/ask";
import { Seen } from "@/components/seen";
import { blockedIn } from "@/lib/market";
import { COVERS, STATES, TRADES, type CoverKey } from "@/lib/quote";
import { liveList } from "@/lib/prices";
import { ensureSample } from "@/lib/sales";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export const metadata = { title: "Get a price: Corgi (unofficial trial demo)" };
export default async function GetStarted({ searchParams }: { searchParams: Promise<{ trade?: string; need?: string }> }) {
  await ensureSample();
  const { trade = "", need = "" } = await searchParams, states = Object.keys(STATES);
  const blocked = Object.fromEntries(await Promise.all(states.map(async (s) => [s, await blockedIn(s)] as const)));
  return <><Seen /><Ask trade={TRADES.includes(trade) ? trade : ""} need={(COVERS as readonly string[]).includes(need) ? (need as CoverKey) : undefined} list={await liveList()} today={today()} blocked={blocked} /></>;
}
