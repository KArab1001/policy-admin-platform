import { Head, Portal } from "@/components/portal";
import { History } from "@/components/policy-parts";
import { needPolicy } from "@/lib/load";
export const dynamic = "force-dynamic";
export default async function Changes() { const { me, v } = await needPolicy(); return <Portal me={me} at="/cover/changes"><Head title="Everything that's changed" sub="Newest first. Nothing here can be edited or removed." /><History events={v.events} /></Portal>; }
