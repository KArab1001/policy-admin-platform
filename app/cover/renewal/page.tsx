import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
import { today } from "@/lib/services";
import { addDays, daysBetween, money, niceDate, plural } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Renewal() {
  const { me, v } = await needPolicy(), p = v.policy, now = v.coverages.filter((c) => !c.ended_on), next = now.reduce((n, c) => n + c.annual, 0), left = daysBetween(today(), p.end_date);
  if (p.status !== "active") return <Portal me={me} at="/cover/renewal"><Head title="Renewal" sub="This policy was cancelled and won't renew." /></Portal>;
  return <Portal me={me} at="/cover/renewal"><Head title={"Renewal"} sub={left > 0 ? `The policy expires ${niceDate(p.end_date)}, in ${plural(left, "day")}.` : `The policy expired ${niceDate(p.end_date)}.`} />
    <dl className="facts"><div><dt>Renewal offer sent by</dt><dd>{niceDate(addDays(p.end_date, -30))}</dd></div><div><dt>Current annual premium</dt><dd>{money(next)}</dd></div></dl>
    <p className="sub">Premium may change at renewal. Online renewal isn't part of this demo.</p></Portal>;
}
