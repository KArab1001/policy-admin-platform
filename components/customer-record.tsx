import Link from "next/link";
import { Head } from "./portal";
import { QuoteCards } from "./quote-cards";
import { usd } from "@/lib/pricing";
import { visiting, type Me } from "@/lib/session";
import type { Row } from "@/lib/db";
import type { Quote } from "@/lib/sales";
import { niceDate } from "@/lib/pricing";

export function CustomerRecord({ me, c, events }: { me: Me; c: Row; events: Row[] }) {
  const open: Quote[] = c.quotes.filter((q: Quote) => q.status === "open"), stuck = !c.policies.length && open.length ? open[open.length - 1] : null;
  return <>
    <Link className="up" href={me.role === "broker" ? "/broker" : "/admin"}>{me.role === "broker" ? "All clients" : "All customers"}</Link>
    <Head title={c.business} sub={`${c.owner}, ${visiting(me) ? "email hidden" : c.email}. ${c.broker ? `${c.broker}, ${c.agent}.` : "Direct customer."}`}>{me.role === "broker" && !c.policies.length && <Link className="btn" href={`/broker/new?client=${c.id}`}>Quote</Link>}</Head>
    {stuck && stuck.step < 3 && <p className="note plain">Quote incomplete. Outstanding: {["business address", "coverage", "limits and values"][stuck.step]}.</p>}
    {c.policies.length > 0 && <section><h2>Policies</h2><ul className="links">{c.policies.map((p: Row) => <li key={p.id}><Link href={`/policies/${p.id}`}><span><b>{p.number}</b><small>{niceDate(p.start_date)} to {niceDate(p.cancelled_on ?? p.end_date)}, {p.status === "active" ? "active" : "cancelled"}</small></span><span>{usd(p.premium)}</span></Link></li>)}</ul></section>}
    {open.length > 0 && <section><h2>{open.length === 1 ? "Open quote" : "Open quotes"}</h2>{open.length > 1 && <p className="sub">Issuing one closes the others.</p>}<QuoteCards quotes={open} me={me} /></section>}
    <section><h2>Activity</h2><ul className="rows">{events.map((e) => <li key={e.seq}><span><b>{e.title}</b><small>{e.number}, {e.actor}</small></span><small className="when">{niceDate(e.created_at)}<br />{e.created_at.slice(11, 16)} UTC</small></li>)}</ul></section></>;
}
