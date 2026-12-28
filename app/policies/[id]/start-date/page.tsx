import { StartDate } from "@/components/change-forms";
import { changePage } from "@/lib/change";
import { BACKDATE_DAYS, today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const d = await changePage((await params).id);
  return <StartDate policy={d.policy} today={today()} back={d.back} error={(await searchParams).error} covers={d.covers} limit={BACKDATE_DAYS} paid={d.paid} />;
}
