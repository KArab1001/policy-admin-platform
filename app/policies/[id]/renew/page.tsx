import Link from "next/link";
import { redirect } from "next/navigation";
import { Portal } from "@/components/portal";
import { Renewal } from "@/components/renewal";
import { changePage } from "@/lib/change";
import { book } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const d = await changePage((await params).id);
  if (d.me.role === "holder") redirect("/cover/renewal");
  return <Portal me={d.me} at={book(d.me)} notice={await searchParams}><Link className="up" href={d.back}>Policy</Link><Renewal me={d.me} v={d.v} /></Portal>;
}
