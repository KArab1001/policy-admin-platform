import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
import { money, niceDate, usd } from "@/lib/pricing";
import { verb } from "@/lib/explain";
export const dynamic = "force-dynamic";
/** Each document shown as a sheet with the customer's own details already on it. */
const Doc = ({ to, name, say, sky, rows }: { to: string; name: string; say: string; sky: string; rows: [string, string][] }) => <li><Link href={to}>
  <span className="on2" aria-hidden="true" style={{ "--sky": `url(/sky/${sky}.webp)` } as React.CSSProperties}><span className="sheet3"><b>{name}</b>{rows.map(([a, b], i) => <span key={i}><i>{a}</i>{b}</span>)}</span></span><b>{name}</b><small>{say}</small></Link></li>;
export default async function Documents() {
  const { me, v } = await needPolicy(), p = v.policy, live = v.coverages.filter((c) => !c.ended_on), cars = live.filter((c) => c.product === "auto");
  return <Portal me={me} at="/cover/documents"><Head title="Documents" sub={`Policy ${p.number}`} /><ul className="papers">
    <Doc to={`/policies/${p.id}/certificate`} name="Certificate of insurance" say="Issue to a landlord, lender or client" sky="c0" rows={[["Insured", me.customer.business], ["Expires", niceDate(p.cancelled_on ?? p.end_date)], ...live.slice(0, 4).map((c): [string, string] => [c.name, usd(c.insured_value)])]} />
    {p.status === "active" && cars.length > 0 && <Doc to={`/policies/${p.id}/cards`} name="Auto ID cards" say="Proof of insurance to keep in each covered vehicle" sky="c2" rows={[["Policy", p.number], ...cars.slice(0, 4).map((c): [string, string] => ["Vehicle", c.name]), ["Effective", niceDate(cars[0].effective_date)], ["Expires", niceDate(p.end_date)]]} />}
    <Doc to="/cover/billing" name="Statement" say="Every charge, credit, payment and refund" sky="c4" rows={[...v.ledger.slice(-4).map((e): [string, string] => [`${verb(e)} ${niceDate(e.created_at).split(",")[0]}`, money(Math.abs(e.amount))]), [v.balance < 0 ? "Refund due" : "Balance due", money(Math.abs(v.balance))]]} /></ul></Portal>;
}
