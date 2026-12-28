import { Head, Portal, Table } from "@/components/portal";
import { requireAdmin } from "@/lib/session";
import { emailLive, stripeLive } from "@/lib/integrations";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Integrations() {
  const me = await requireAdmin(), rows = await query("select * from integration_log order by seq desc limit 100");
  return <Portal me={me} at="/admin/integrations"><Head title="Integrations" sub="Every message to and from the services we use." />
    <dl className="facts"><div><dt>Stripe</dt><dd>{stripeLive() ? "Connected" : "Simulated"}</dd><small>Payments and refunds, test mode</small></div><div><dt>Resend</dt><dd>{emailLive() ? "Connected" : "Simulated"}</dd><small>Emails, sent to a test inbox</small></div></dl>
    <section><h2>Activity log</h2><Table empty="Nothing yet." cols={[["Time (UTC)"], ["Service"], ["Action"], ["Status"], ["Detail"], ["Reference"]]} rows={rows.map((r) => [r.created_at.slice(0, 19).replace("T", " "), `${r.provider} (${r.mode})`, r.action, r.status, r.detail, <code key="c">{r.external_id ?? "none"}</code>])} /></section></Portal>;
}
