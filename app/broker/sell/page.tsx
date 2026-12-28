import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { checkSale, isState } from "@/lib/market";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, STATES, allowed } from "@/lib/quote";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Sell({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker(), sp = await searchParams, state: keyof typeof STATES = isState(sp.state) ? sp.state : "CA", cover = allowed([String(sp.cover)])[0] ?? "liability";
  const list = await checkSale(state, [cover], me.user), ok = list.every((c) => c.ok);
  return <Portal me={me} at="/broker/sell"><Head title={ok ? "Yes, you can sell this" : "No, not yet"} sub={`${PRODUCTS[cover].label} in ${STATES[state]}.`}>{ok && <Link className="btn" href="/broker/new">Quote for a client</Link>}</Head>
    <section><h2>What do you want to sell?</h2><form className="inline"><label>State<select name="state" defaultValue={state} key={state}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><label>Cover<select name="cover" defaultValue={cover} key={cover}>{COVERS.map((c) => <option key={c} value={c}>{PRODUCTS[c].label}</option>)}</select></label><button className="btn">Check</button></form>
      <ul className="rows">{list.map((c) => <li key={c.what}><span><b>{c.what}</b><small>{c.why}</small></span><span className={`tag ${c.ok ? "succeeded" : "failed"}`}>{c.ok ? "Yes" : "No"}</span></li>)}</ul></section>
    <p className="fine">We check again when you send a quote, issue a policy or add cover. Sample rules, not legal advice.</p></Portal>;
}
