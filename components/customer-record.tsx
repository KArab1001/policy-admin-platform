import Link from "next/link";
import { Head } from "./portal";
import { QuoteCards } from "./quote-cards";
import { usd } from "@/lib/pricing";
import type { Me } from "@/lib/session";
import type { Row } from "@/lib/db";
import type { Quote } from "@/lib/sales";
import { niceDate } from "@/lib/pricing";

const HELP = ["They haven't told us where the business is. A quick reminder is usually enough.", "They haven't chosen cover yet. They may not know which they need, so suggest one.", "They haven't said how much cover they need. They may not know, so offer to work it out with them."];
export function CustomerRecord({ me, c, events }: { me: Me; c: Row; events: Row[] }) {
  const open: Quote[] = c.quotes.filter((q: Quote) => q.status === "open"), stuck = !c.policies.length && open.length ? open[open.length - 1] : null;
  return <>
    <Link className="up" href={me.role === "broker" ? "/broker" : "/admin"}>{me.role === "broker" ? "All clients" : "All customers"}</Link>
    <Head title={c.business} sub={`${c.owner}, ${c.email}. ${c.broker ? `Came through ${c.broker}, looked after by ${c.agent}.` : "Came to us directly."}`} />
    {stuck && stuck.step < 3 && <section className="why-due"><h2 className="small">Stopped at {["where the business is", "choosing cover", "how much cover they need"][stuck.step]}</h2><p>{HELP[stuck.step]}</p></section>}
    {c.policies.length > 0 && <section><h2>Policies</h2><ul className="links">{c.policies.map((p: Row) => <li key={p.id}><Link href={`/policies/${p.id}`}><span><b>{p.number}</b><small>{niceDate(p.start_date)} to {niceDate(p.cancelled_on ?? p.end_date)}, {p.status === "active" ? "active" : "cancelled"}</small></span><span>{usd(p.premium)}</span></Link></li>)}</ul></section>}
    {open.length > 0 && <section><h2>{open.length === 1 ? "Open quote" : `${open.length} quotes to choose from`}</h2>{open.length > 1 && <p className="sub">These cover the same business, so they only need one. When one is paid for or issued, it becomes the policy and the others close.</p>}<QuoteCards quotes={open} me={me} /></section>}
    <section><h2>What happened</h2><ul className="rows">{events.map((e) => <li key={e.seq}><span><b>{e.title}</b><small>{e.number}, {e.actor}</small></span><small className="when">{niceDate(e.created_at)}<br />{e.created_at.slice(11, 16)} UTC</small></li>)}</ul></section></>;
}
