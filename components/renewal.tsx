import Link from "next/link";
import { offerRenewal, pay } from "@/app/actions";
import { addDays, daysBetween, money, niceDate, plural, termEnd, usd } from "@/lib/pricing";
import { canRenew, opensOn, renewalOf, renewLines } from "@/lib/renew";
import { getPolicy, today } from "@/lib/services";
import type { Me } from "@/lib/session";
import { Coverages, type Full } from "./policy-parts";
import { Head } from "./portal";
import { RenewForm } from "./renew-form";
import { Go } from "./ui";
/** One renewal page for the customer, their broker and staff. */
export async function Renewal({ me, v }: { me: Me; v: Full }) {
  const p = v.policy, t = today(), mine = me.role === "holder", left = daysBetween(t, p.end_date), done = await renewalOf(p.id), next = done && (await getPolicy(done.id));
  const now = v.coverages.filter((c) => !c.ended_on).reduce((n, c) => n + c.annual, 0), bill = mine ? `/cover/billing?policy=${p.id}` : `/policies/${p.id}`;
  if (p.status !== "active") return <Head title="Renewal" sub="This policy was canceled and won't renew." />;
  if (next) return <><Head title="Renewal" sub={`Renewed as ${next.policy.number}.`}>{mine && next.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={next.policy.id} /><Go>Pay</Go></form>}</Head>
    <dl className="facts"><div><dt>Next term</dt><dd>{niceDate(next.policy.start_date)}</dd><small>to {niceDate(next.policy.end_date)}</small></div><div><dt>Annual premium</dt><dd>{usd(next.coverages.filter((c) => !c.ended_on).reduce((n, c) => n + c.annual, 0))}</dd></div><div><dt>{next.balance < 0 ? "Refund due" : "Balance due"}</dt><dd>{money(Math.abs(next.balance))}</dd><small><Link href={mine ? `/cover/billing?policy=${next.policy.id}` : `/policies/${next.policy.id}`}>{mine ? "View billing" : "View policy"}</Link></small></div></dl>
    <section><h2>Coverage from {niceDate(next.policy.start_date)}</h2><Coverages v={next} /></section>
    <section><h2>Manage renewal</h2><p className="sub">Changes to the current term don't carry over. Make them here as well.</p><ul className="links">{[["add", "Add coverage", "Starts with the next term or later"], ["change", "Change limits", "Increase, reduce or remove a coverage"], ["cancel", "Cancel renewal", "The current term isn't affected"]].map(([to, a, b]) => <li key={to}><Link href={`/policies/${next.policy.id}/${to}`}><span><b>{a}</b><small>{b}</small></span><span aria-hidden="true">→</span></Link></li>)}</ul></section></>;
  const facts = <dl className="facts"><div><dt>Current term ends</dt><dd>{niceDate(p.end_date)}</dd>{left > 0 && <small>In {plural(left, "day")}</small>}</div><div><dt>Current annual premium</dt><dd>{usd(now)}</dd></div><div><dt>{canRenew(p, t) ? "Next term" : "Renewal opens"}</dt><dd>{niceDate(canRenew(p, t) ? p.end_date : opensOn(p))}</dd>{canRenew(p, t) && <small>to {niceDate(termEnd(p.end_date))}</small>}</div></dl>;
  if (left <= 0) return <Head title="Renewal" sub={`The policy expired ${niceDate(p.end_date)}. Get a new quote to be insured again.`} />;
  if (!canRenew(p, t)) return <><Head title="Renewal" sub={`Policy ${p.number}`} />{facts}<section><h2>How renewal works</h2><ul className="rows"><li><span><b>{niceDate(opensOn(p))}</b><small>The renewal premium is shown here, at the rates on that day.</small></span></li><li><span><b>Before {niceDate(p.end_date)}</b><small>Update the insured values, vehicle values and payroll, then pay for the next term.</small></span></li><li><span><b>{niceDate(p.end_date)}</b><small>The next term starts the day this one ends, so there is no gap. Without a renewal, the last day of coverage is {niceDate(addDays(p.end_date, -1))}.</small></span></li></ul></section></>;
  return <><Head title="Renewal" sub={`${mine ? "" : `${p.business}, `}${p.number}`}>{!mine && <form action={offerRenewal}><input type="hidden" name="policyId" value={p.id} /><Go className="btn line">Email</Go></form>}</Head>{facts}
    {v.balance > 0 && <p className="note plain">{money(v.balance)} is due on the current term. <Link href={bill}>Pay it</Link> before renewing.</p>}
    <section><h2>Next term</h2><p className="sub">Update any amount that has changed. {mine ? "The renewal is confirmed once payment clears." : "Renewing bills the client. Email sends them the offer to review and pay themselves."}</p><RenewForm policyId={p.id} lines={await renewLines(p)} customer={mine} disabled={v.balance > 0} /></section></>;
}
