import { StartForm } from "@/components/quote-form";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) { await requireBroker(); return <StartForm broker error={(await searchParams).error} />; }
