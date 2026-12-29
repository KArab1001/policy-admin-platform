import { Cancel } from "@/components/change-forms";
import { Portal } from "@/components/portal";
import { changePage } from "@/lib/change";
import { book } from "@/lib/session";
import { renewalOf } from "@/lib/renew";
import { today } from "@/lib/services";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; on?: string }> }) {
  const d = await changePage((await params).id);
  return <Portal me={d.me} at={book(d.me)}><Cancel policy={d.policy} today={today()} back={d.back} error={(await searchParams).error} pick={(await searchParams).on} covers={d.covers} renewal={(await renewalOf(d.policy.id))?.number} /></Portal>;
}
