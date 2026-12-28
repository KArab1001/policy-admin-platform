import { AddCover } from "@/components/change-forms";
import { changePage } from "@/lib/change";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; kind?: string }> }) {
  const d = await changePage((await params).id);
  const sp = await searchParams;
  return <AddCover kind={sp.kind} policy={d.policy} today={today()} back={d.back} error={sp.error} covers={d.covers} />;
}
