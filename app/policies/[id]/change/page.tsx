import { ChangeCover } from "@/components/change-forms";
import { Portal } from "@/components/portal";
import { changePage } from "@/lib/change";
import { home } from "@/lib/session";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const d = await changePage((await params).id);
  return <Portal me={d.me} at={home(d.me)}><ChangeCover policy={d.policy} today={today()} back={d.back} error={(await searchParams).error} covers={d.covers} /></Portal>;
}
