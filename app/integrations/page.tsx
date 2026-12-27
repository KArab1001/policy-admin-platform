import { Shell } from "@/components/shell";
import { requireBroker } from "@/lib/session";
import { emailLive, stripeLive } from "@/lib/integrations";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Integrations() {
  const me = await requireBroker();
  const rows = await query("select * from integration_log order by seq desc limit 100");
  const S = ({ on, name, what }: { on: boolean; name: string; what: string }) => <li><small>{on ? "Connected, test mode" : "Simulated"}</small><b>{name}</b><span>{what}</span></li>;
  return <Shell me={me}><h1>Integrations</h1>
    <ul className="covers"><S on={stripeLive()} name="Stripe" what="Takes payments and sends refunds" /><S on={emailLive()} name="Resend" what="Emails the customer when money changes" /></ul>
    <section><h2>Activity log</h2>{rows.length === 0 ? <p className="sub">Nothing yet. Make a payment or change a policy to see it here.</p> : <div className="scroll"><table><thead><tr><th>Time (UTC)</th><th>Service</th><th>Action</th><th>Status</th><th>Detail</th><th>Reference</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.seq}><td>{r.created_at.slice(0, 19).replace("T", " ")}</td><td>{r.provider} ({r.mode})</td><td>{r.action}</td><td>{r.status}</td><td>{r.detail}</td><td><code>{r.external_id ?? "none"}</code></td></tr>)}
    </tbody></table></div>}</section></Shell>;
}
