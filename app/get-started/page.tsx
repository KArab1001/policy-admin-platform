import { StartForm } from "@/components/quote-form";
import { Seen } from "@/components/seen";
import { TRADES } from "@/lib/quote";
import { ensureSample } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function GetStarted({ searchParams }: { searchParams: Promise<{ error?: string; trade?: string }> }) {
  await ensureSample();
  const { error, trade = "" } = await searchParams;
  return <><Seen /><StartForm error={error} trade={TRADES.includes(trade) ? trade : ""} /></>;
}
