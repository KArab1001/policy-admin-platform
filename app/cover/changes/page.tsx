import { Head, Portal } from "@/components/portal";
import { History } from "@/components/policy-parts";
import { needPolicy } from "@/lib/load";
export const dynamic = "force-dynamic";
export default async function Changes() { const { me, v } = await needPolicy(); return <Portal me={me} at="/cover/changes"><Head title="Policy history" sub="Newest first. Entries are permanent." /><section><History events={v.events} /></section></Portal>; }
