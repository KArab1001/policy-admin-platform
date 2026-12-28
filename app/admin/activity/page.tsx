import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { WHO, activity, isWho } from "@/lib/audit";
import { niceDate } from "@/lib/pricing";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Log({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, who = isWho(sp.who) ? sp.who : "all", find = String(sp.find ?? "").slice(0, 80), show = Math.min(500, Math.max(50, Number(sp.show) || 50));
  const rows = await activity({ who, find, limit: show + 1 }), more = rows.length > show, to = (o: object) => "?" + new URLSearchParams({ who, find, ...o });
  return <Portal me={me} at="/admin/activity"><Head title="Who changed what" sub="Newest first. Nothing here can be edited."><a className="btn line" href={`/admin/activity/download${to({})}`} download>Download</a></Head>
    <section><div className="bar"><nav aria-label="Who did it" className="seg">{Object.entries(WHO).map(([k, t]) => <Link key={k} href={to({ who: k })} scroll={false} aria-current={k === who ? "true" : undefined}>{t}</Link>)}</nav>
      <form className="find" role="search"><input type="hidden" name="who" value={who} /><input type="search" name="find" aria-label="Find a name, policy or change" placeholder="Name, policy or change" defaultValue={find} key={find} /><button className="btn line">Find</button></form></div>
      {rows.length ? <ul className="rows log">{rows.slice(0, show).map((r, i) => <li key={i}><span><b>{r.title}</b>{r.business && <>, {r.link ? <Link href={r.link}>{r.business}</Link> : r.business}</>}<small>{r.detail}</small></span><small className="when"><b>{r.who}</b>{niceDate(r.at)}, {r.at.slice(11, 16)} UTC</small></li>)}</ul> : <p className="sub">Nothing matches.</p>}
      {more && show < 500 && <Link className="btn line" href={to({ show: String(show + 50) })} scroll={false}>Show more</Link>}{more && show >= 500 && <p className="fine">Download it to see older changes.</p>}</section></Portal>;
}
