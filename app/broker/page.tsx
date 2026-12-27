import Link from "next/link";
import { Balance, Shell } from "@/components/shell";
import { requireBroker } from "@/lib/session";
import { workQueue } from "@/lib/operations";
import { listPolicies } from "@/lib/services";
import { money, niceDate } from "@/lib/pricing";
import { reset } from "../actions";
export const dynamic = "force-dynamic";

export default async function Broker({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker();
  const [list, tasks] = await Promise.all([listPolicies(), workQueue()]);
  const t = (f: (p: any) => number) => money(list.reduce((n, p) => n + f(p), 0));
  return (
    <Shell me={me} notice={await searchParams}>
      <div className="head"><h1>Policies</h1><Link className="btn" href="/broker/new">Issue a policy</Link></div>
      <section><h2>{tasks.length ? "Needs attention" : "Nothing needs attention"}</h2>
        {tasks.length > 0 && <ul className="list tasks">{tasks.slice(0, 5).map((x, i) => <li key={i}><Link href={`/policies/${x.policyId}`}><span><b>{x.title}</b><small>{x.business}</small></span><span>{x.detail}</span><span className={`tag ${x.urgent ? "failed" : ""}`}>{x.urgent ? "Do now" : "Watching"}</span></Link></li>)}</ul>}</section>
      <dl className="totals">
        <div><dt>Premium billed</dt><dd>{t((p) => p.premium)}</dd></div>
        <div><dt>Collected</dt><dd>{t((p) => p.collected)}</dd></div>
        <div><dt>Waiting to be paid</dt><dd>{t((p) => Math.max(0, p.balance))}</dd></div>
        <div><dt>Refunds due</dt><dd>{t((p) => Math.max(0, -p.balance))}</dd></div>
      </dl>
      <section><h2>All policies</h2><ul className="list">
        {list.map((p) => (
          <li key={p.id}><Link href={`/policies/${p.id}`}>
            <span><b>{p.business}</b><small>{p.owner} · {p.number}</small></span>
            <span className="term">{niceDate(p.start_date)} to {niceDate(p.cancelled_on ?? p.end_date)}{p.status === "cancelled" && <small>Cancelled</small>}</span>
            <Balance cents={p.balance} />
          </Link></li>
        ))}
      </ul></section>
      <form action={reset} className="reset"><button className="link">Reset demo data</button><small>Deletes every policy and brings back the three sample studios.</small></form>
    </Shell>
  );
}
