import { Shell } from "@/components/shell";
import { NewPolicy } from "@/components/forms";
import { requireBroker } from "@/lib/session";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function New({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker();
  return <Shell me={me} notice={await searchParams}><h1>Issue a policy</h1><NewPolicy today={today()} /></Shell>;
}
