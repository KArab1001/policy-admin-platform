import { StartForm } from "@/components/quote-form";
import { ensureSample } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function GetStarted({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await ensureSample();
  return <StartForm error={(await searchParams).error} />;
}
