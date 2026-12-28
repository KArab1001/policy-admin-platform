import { saveLicense, saveRule } from "@/app/actions";
import { Head, Portal, Table } from "@/components/portal";
import { Go } from "@/components/ui";
import { query } from "@/lib/db";
import { licenses, rules, stopped } from "@/lib/market";
import { PRODUCTS, niceDate } from "@/lib/pricing";
import { COVERS, STATES } from "@/lib/quote";
import { today } from "@/lib/services";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
const TAG = { yes: ["succeeded", "Approved"], review: ["pending", "In review"], no: ["failed", "Not approved"] } as const;
const States = () => <label>State<select name="state">{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>;
export default async function Compliance({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), [all, held, no, people] = await Promise.all([rules(), licenses(), stopped(), query("select id, name from broker_users where role<>'assistant' order by name")]), t = today();
  const late = held.filter((l) => l.expires_on < t).length;
  return <Portal me={me} at="/admin/compliance" notice={await searchParams}><Head title="Where we can sell" sub={`Each US state decides. If it says no here, the sale stops.${late ? ` ${late} broker license${late === 1 ? " has" : "s have"} run out.` : ""}`} />
    <section><h2>State by state</h2><Table empty="" cols={[["State"], ...COVERS.map((c): [string] => [PRODUCTS[c].label])]} rows={Object.entries(STATES).map(([s, n]) => [n, ...COVERS.map((c) => { const [cls, text] = TAG[all.find((r) => r.state === s && r.product === c)?.status ?? "no"]; return <span key={c} className={`tag ${cls}`}>{text}</span>; })])} />
      <form action={saveRule} className="inline"><States /><label>Cover<select name="product">{COVERS.map((c) => <option key={c} value={c}>{PRODUCTS[c].label}</option>)}</select></label><label>Set to<select name="status">{Object.entries(TAG).map(([k, [, n]]) => <option key={k} value={k}>{n}</option>)}</select></label><Go>Save rule</Go></form></section>
    <section><h2>Broker licenses</h2><Table empty="No licenses on file." cols={[["Person"], ["Broker"], ["State"], ["License"]]} rows={held.map((l) => [l.name, l.broker, STATES[l.state as keyof typeof STATES], <span key="s" className={`tag ${l.expires_on < t ? "failed" : "succeeded"}`}>{l.expires_on < t ? "Ran out" : "Valid until"} {niceDate(l.expires_on)}</span>])} />
      <form action={saveLicense} className="inline"><label>Person<select name="userId">{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><States /><label>Runs out on<input type="date" name="expires" required /></label><Go>Save license</Go></form></section>
    <section><h2>Sales we stopped</h2>{no.length ? <ul className="rows">{no.map((x) => <li key={x.seq}><span><b>{x.business}</b><small>{x.detail}</small></span><small className="when"><b>{x.actor}</b>{niceDate(x.created_at)}</small></li>)}</ul> : <p className="sub">None yet.</p>}</section>
    <p className="fine">Sample rules made up for this demo. Not legal advice.</p></Portal>;
}
