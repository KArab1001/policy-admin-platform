import { AddCover } from "@/components/change-forms";
import { changePage } from "@/lib/change";
import { liveRates } from "@/lib/prices";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; kind?: string }> }) {
  const d = await changePage((await params).id);
  const sp = await searchParams;
  return <AddCover rates={await liveRates()} kind={sp.kind} policy={d.policy} today={today()} back={d.back} error={sp.error} covers={d.covers} />;
}
