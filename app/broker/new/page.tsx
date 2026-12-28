import { liveRates } from "@/lib/prices";
import { StartForm } from "@/components/quote-form";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) { await requireBroker(); return <StartForm rates={await liveRates()} broker error={(await searchParams).error} />; }
