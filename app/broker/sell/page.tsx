import { Head, Portal, Table } from "@/components/portal";
import { checkSale, isState } from "@/lib/market";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, STATES, allowed } from "@/lib/quote";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Sell({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker(), sp = await searchParams, state: keyof typeof STATES = isState(sp.state) ? sp.state : "CA", cover = allowed([String(sp.cover)])[0] ?? "liability";
  const list = await checkSale(state, [cover], me.user), ok = list.every((c) => c.ok);
  return <Portal me={me} at="/broker/sell"><Head title={"Eligibility"} sub="Check whether a coverage can be sold in a state." />
    <section><h2>{PRODUCTS[cover].label} in {STATES[state]}: {ok ? "eligible" : "not eligible"}</h2><form className="inline"><label>State<select name="state" defaultValue={state} key={state}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><label>Coverage<select name="cover" defaultValue={cover} key={cover}>{COVERS.map((c) => <option key={c} value={c}>{PRODUCTS[c].label}</option>)}</select></label><button className="btn">Check</button></form>
      <Table empty="" cols={[["Requirement"], ["Detail", "detail"], ["Result"]]} rows={list.map((c) => [c.what, c.why, <span key="r" className={`tag ${c.ok ? "succeeded" : "failed"}`}>{c.ok ? "Yes" : "No"}</span>])} /></section>
    <p className="fine">Checked again when a quote is sent, a policy is issued or coverage is added. Sample rules, not legal advice.</p></Portal>;
}
