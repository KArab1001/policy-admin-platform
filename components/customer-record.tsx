import Link from "next/link";
import { headers } from "next/headers";
import { inviteCode } from "@/lib/share";
import { Copy } from "./copy";
import { Head, Table } from "./portal";
import { QuoteCards } from "./quote-cards";
import { Go } from "./ui";
import { requote } from "@/app/actions";
import { usd } from "@/lib/pricing";
import { visiting, type Me } from "@/lib/session";
import type { Row } from "@/lib/db";
import type { Quote } from "@/lib/sales";
import { niceDate } from "@/lib/pricing";

export async function CustomerRecord({ me, c, events }: { me: Me; c: Row; events: Row[] }) {
  const open: Quote[] = c.quotes.filter((q: Quote) => q.status === "open");
  const at = c.quotes.map((q: Quote) => q.answers).findLast((a: Quote["answers"]) => a.street), where = c.address || (at && `${at.street}, ${at.city}, ${at.state} ${at.zip}`);
  const h = await headers(), url = open.length > 0 && me.role === "broker" && `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/invite/${inviteCode(open[0].id)}`;
  return <>
    <Link className="up" href={me.role === "broker" ? "/broker" : "/admin"}>{me.role === "broker" ? "Clients" : "Customers"}</Link>
    <Head title={c.business} sub={c.broker ? `${c.broker}, ${c.agent}` : "Direct customer"}>{me.role === "broker" && !c.policies.length && !open.length && <Link className="btn" href={`/broker/new?client=${c.id}`}>Quote</Link>}{me.role === "broker" && c.policies.length > 0 && !c.active.length && !open.length && <form action={requote}><input type="hidden" name="customerId" value={c.id} /><Go>Quote</Go></form>}</Head>
    <dl className="facts who2"><div><dt>Contact</dt><dd>{c.owner}</dd><small>{visiting(me) ? "Email hidden" : c.email}</small></div><div><dt>Business type</dt><dd>{c.trade || "Not entered"}</dd></div><div><dt>Address</dt><dd>{where || "Not entered"}</dd></div></dl>
    {c.policies.length > 0 && <section><h2>Policies</h2><Table empty="" cols={[["Policy"], ["Effective"], ["Expires"], ["Status"], ["Annual premium", "r"]]} rows={c.policies.map((p: Row) => [<Link key="p" href={`/policies/${p.id}`}>{p.number}</Link>, niceDate(p.start_date), niceDate(p.cancelled_on ?? p.end_date), p.status !== "active" ? "Canceled" : p.upcoming ? "Renewal, not started" : p.renewed ? "Active, renewed" : "Active", usd(p.premium)])} /></section>}
    {open.length > 0 && <section><h2>{open.length === 1 ? "Open quote" : "Open quotes"}</h2>{open.length > 1 && <p className="sub">Issuing one closes the others.</p>}<QuoteCards quotes={open} me={me} />{url && <div className="gap"><Copy url={url} label="Client link" /><p className="fine gap">Opens the client's account, where they can complete and buy the quote. It stops working once the quote is bought.</p></div>}</section>}
    <section><h2>Activity</h2><Table empty="No activity yet." cols={[["Action"], ["Quote"], ["User"], ["Time (UTC)"]]} rows={events.map((e) => [e.title, e.number, e.actor, `${niceDate(e.created_at)}, ${e.created_at.slice(11, 16)}`])} /></section></>;
}
