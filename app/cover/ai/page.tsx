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
  return <Portal me={me} at="/cover/ai" notice={await searchParams}><Head title="Use your own AI" sub="Let your assistant answer questions about your cover." />
    <div className="two dash"><section><h2>Connect one</h2><NewKey url={`${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/api/mcp`} /></section>
      <section><h2>What it can do</h2><ul className="rows">{[["Read your cover and bill", "Yes"], ["See your claims", "Yes"], ["Draft a claim", "If you allow it"], ["Send a claim", "Never"], ["Pay, change or cancel", "Never"]].map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul></section></div>
    <section><h2>Switched on</h2>{keys.length ? <ul className="rows">{keys.map((k) => <li key={k.id}><span><b>{k.name}</b><small>Ends in {k.tail}. {k.can_claim ? "Reads and drafts claims" : "Reads only"}. {k.last_used_at ? `Last used ${niceDate(k.last_used_at)}` : "Not used yet"}.</small></span><form action={dropKey}><input type="hidden" name="keyId" value={k.id} /><Go className="btn line">Switch off</Go></form></li>)}</ul> : <p className="sub">Nothing is connected.</p>}</section>
    <p className="fine">Anyone with the key can read your cover, so treat it like a password.</p></Portal>;
}
