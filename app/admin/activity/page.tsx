import { Pick } from "@/components/pick";
import Link from "next/link";
import { Head, Portal, Table } from "@/components/portal";
import { WHO, activity, isWho } from "@/lib/audit";
import { niceDate } from "@/lib/pricing";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Log({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, who = isWho(sp.who) ? sp.who : "all", find = String(sp.find ?? "").slice(0, 80), show = Math.min(500, Math.max(50, Number(sp.show) || 50));
  const rows = await activity({ who, find, limit: show + 1 }), more = rows.length > show, to = (o: object) => "?" + new URLSearchParams({ who, find, ...o });
  return <Portal me={me} at="/admin/activity"><Head title="Activity" sub="Newest first. Entries are permanent."><a className="btn line" href={`/admin/activity/download${to({})}`} download>Download</a></Head>
    <section><div className="bar"><Pick name="who" label="Changed by" value={who} options={Object.entries(WHO)} keep={{ find }} />
      <form className="find" role="search"><input type="hidden" name="who" value={who} /><input type="search" name="find" aria-label="Find a name, policy or change" placeholder="Name, policy or change" defaultValue={find} key={find} /><button className="btn line">Find</button></form></div>
      <Table empty="Nothing matches." cols={[["Action"], ["Account"], ["Detail", "detail"], ["User"], ["Time (UTC)"]]} rows={rows.slice(0, show).map((r) => [r.title, r.link && r.business ? <Link key="a" href={r.link}>{r.business}</Link> : r.business, r.detail, r.who, <span key="t" className="keep">{niceDate(r.at)}, {r.at.slice(11, 16)}</span>])} />
      {more && show < 500 && <Link className="btn line" href={to({ show: String(show + 50) })} scroll={false}>More</Link>}{more && show >= 500 && <p className="fine">Download it to see older changes.</p>}</section></Portal>;
}
