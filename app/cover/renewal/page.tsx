import { Head, Portal } from "@/components/portal";
import { needPolicy } from "@/lib/load";
import { today } from "@/lib/services";
import { addDays, daysBetween, money, niceDate, plural } from "@/lib/pricing";
export const dynamic = "force-dynamic";
export default async function Renewal() {
  const { me, v } = await needPolicy(), p = v.policy, now = v.coverages.filter((c) => !c.ended_on), next = now.reduce((n, c) => n + c.annual, 0), left = daysBetween(today(), p.end_date);
  if (p.status !== "active") return <Portal me={me} at="/cover/renewal"><Head title="This policy won't renew" sub="It was cancelled." /></Portal>;
  return <Portal me={me} at="/cover/renewal"><Head title={left > 0 ? `${plural(left, "day")} until you renew` : "Your policy has ended"} sub={`Your cover ends on ${niceDate(p.end_date)}.`} />
    <dl className="facts"><div><dt>We'll send your new price on</dt><dd>{niceDate(addDays(p.end_date, -30))}</dd></div><div><dt>A full year of what you have now</dt><dd>{money(next)}</dd></div></dl>
    <p className="sub">That's the price you have now for {now.map((c) => c.name.toLowerCase()).join(", ")}. Prices can change when you renew. Renewing online isn't built in this demo.</p></Portal>;
}
