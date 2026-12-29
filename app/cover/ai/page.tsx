import { headers } from "next/headers";
import { dropKey } from "@/app/actions";
import { NewKey } from "@/components/ai-key";
import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { keysFor } from "@/lib/ai";
import { needPolicy } from "@/lib/load";
import { niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Ai({ searchParams }: { searchParams: Promise<any> }) {
  const { me } = await needPolicy(), h = await headers(), keys = await keysFor(me.customer.id);
  return <Portal me={me} at="/cover/ai" notice={await searchParams}><Head title="Assistants" sub="Connect an AI assistant to this policy." />
    <div className="two dash"><section><h2>New connection</h2><NewKey url={`${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/api/mcp`} /></section>
      <section><h2>Permissions</h2><ul className="rows">{[["Read coverage and billing", "Yes"], ["Read claims", "Yes"], ["Draft a claim", "Optional"], ["Submit a claim", "Never"], ["Pay, change or cancel", "Never"]].map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul></section></div>
    <section><h2>Active connections</h2>{keys.length ? <ul className="rows">{keys.map((k) => <li key={k.id}><span><b>{k.name}</b><small>Ends in {k.tail}. {k.can_claim ? "Reads and drafts claims" : "Reads only"}. {k.last_used_at ? `Last used ${niceDate(k.last_used_at)}` : "Not used yet"}.</small></span><form action={dropKey}><input type="hidden" name="keyId" value={k.id} /><Go className="btn line">Revoke</Go></form></li>)}</ul> : <p className="empty">No active connections.</p>}</section>
    <p className="fine">Anyone with the key can read this policy. Treat it like a password.</p></Portal>;
}
