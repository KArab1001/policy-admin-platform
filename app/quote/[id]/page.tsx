import Link from "next/link";
import { redirect } from "next/navigation";
import { StepForm } from "@/components/quote-form";
import { BASE, basisOf, pct, usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { Portal } from "@/components/portal";
import { Flow } from "@/components/flow";
import { Voyage } from "@/components/voyage";
import { brokerQuoteDone, buy, issue } from "@/app/actions";
import { canChange, canSee, book, home, requireMe } from "@/lib/session";
import { blockedIn } from "@/lib/market";
import { liveRates } from "@/lib/prices";
import { getQuote } from "@/lib/sales";
import { syncPending, today } from "@/lib/services";
import { niceDate, termEnd } from "@/lib/pricing";
import { quoteLines, quoteTotal } from "@/lib/quote";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
const Doc = ({ to, children }: { to: string; children: string }) => <a href={`/legal/${to}`} target="_blank">{children}</a>;
const Agree = ({ children }: { children: React.ReactNode }) => <label className="tick"><input type="checkbox" name="agree" required /><span>{children}</span></label>;

export default async function QuotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ step?: string; error?: string }> }) {
  const me = await requireMe(), { id } = await params, sp = await searchParams;
  let q = await getQuote(id);
  if (!q || !canSee(me, { id: q.customer_id, broker_id: q.broker_id, agent_id: q.agent_id })) redirect(home(me));
  // They may have paid and closed the tab before coming back.
  if (q.policy_id && q.status === "open") { await syncPending(q.policy_id); q = (await getQuote(id))!; }
  if (q.status === "bought") redirect(me.role === "holder" ? "/cover" : `/policies/${q.policy_id}`);
  if (q.status === "closed") redirect(me.role === "holder" ? "/cover/quotes" : home(me));
  const step = Math.min(Math.max(Number(sp.step) || q.step + 1, 1), q.step + 1, 4);
  const exit = me.role === "holder" ? "/cover/quotes" : me.role === "broker" ? `/broker/clients/${q.customer_id}` : `/admin/customers/${q.customer_id}`;
  const flight = me.role === "holder" && <Voyage at={step < 4 ? step : 5} />;
  if (step < 4) return <>{flight}<Portal me={me} at={book(me)}><StepForm key={step} client={me.role !== "holder"} rates={await liveRates()} blocked={step === 2 ? await blockedIn(q.answers.state) : []} q={{ id, business: q.business, trade: q.trade, answers: q.answers }} step={step} today={today()} error={sp.error} back={step === 1 ? exit : `/quote/${id}?step=${step - 1}`} /></Portal></>;

  const a = q.answers, lines = quoteLines(q), total = quoteTotal(q);
  const late = a.start! < today() || q.expires_on! < today();
  const [last] = q.policy_id ? await query("select status from payments where policy_id=$1 order by created_at desc limit 1", [q.policy_id]) : [];
  const pays = new Set(lines.map((l) => l.product)), yes: string[] = [], no: string[] = ["Wear and tear"];
  if (pays.has("property")) { yes.push("Fire, smoke, theft and burst pipes"); no.push("Flood and earthquake"); }
  if (pays.has("liability")) yes.push("Third-party injury and property damage"); else no.push("Third-party injury and property damage");
  if (pays.has("auto")) yes.push(`Collision, theft and damage: ${a.vehicleName}`); else no.push("Business vehicles");
  if (pays.has("workers")) yes.push("Employee injuries at work"); else no.push("Employee injuries at work");
  if (pays.has("cyber")) yes.push("Cyber attacks and data breaches"); else no.push("Cyber attacks and data breaches");
  return (
    <>{flight}<Portal me={me} at={book(me)}><Flow wide back={{ href: exit, label: me.role === "holder" ? "Quotes" : q.business }} title={`Quote ${q.number}`} sub={`For ${q.business}`} slip={<>
        <div><p className="soft">Annual premium</p><p className="huge" data-total={total}>{usd(total)}</p></div>
        <dl className="lines"><div><dt>Policy term</dt><dd>{niceDate(a.start!)}<br />to {niceDate(termEnd(a.start!))}</dd></div><div><dt>Quote valid until</dt><dd>{niceDate(q.expires_on!)}</dd></div></dl>
        <div className="end">
          {q.review === "needed" ? <p className="note plain">Referred to underwriting because of a prior claim. The policy can be issued once approved.</p>
            : q.review === "declined" ? <p className="note plain">Declined by underwriting.</p>
            : late ? <Link className="btn" href={`/quote/${id}?step=3`}>Update</Link>
            : me.role === "holder" ? <form action={buy} className="stack"><input type="hidden" name="quoteId" value={id} /><Agree>I accept the <Doc to="terms">terms</Doc>, and I've read the <Doc to="policy">policy wording</Doc> and <Doc to="refunds">refund rules</Doc>.</Agree><Go className="btn">Buy</Go></form>
            : <>{canChange(me) && <form action={issue} className="stack"><input type="hidden" name="quoteId" value={id} /><Agree>My client has accepted the <Doc to="terms">terms</Doc> and <Doc to="policy">policy wording</Doc>.</Agree><Go className="btn">Issue</Go></form>}
              {me.role === "broker" && <form action={brokerQuoteDone}><input type="hidden" name="quoteId" value={id} /><Go className="btn line">Save</Go></form>}</>}
          <p className="soft small">{me.role === "holder" ? "Your certificate of insurance is available once payment clears." : canChange(me) ? "Issuing binds the policy and bills the client." : "An agent or the owner has to issue this policy."}</p></div></>}>
        {sp.error && <p className="note bad" role="alert">{sp.error}</p>}
        {!sp.error && last?.status === "failed" && <p className="note bad">The last card was declined. Nothing was taken.</p>}
        <section><div className="bar"><h2>Premium breakdown</h2><Link href={`/quote/${id}?step=3`}>Edit quote</Link></div><dl className="lines sums">{lines.map((l) => <div key={l.product}><dt><b>{l.name}</b><small>{basisOf(l.product)} {usd(l.insuredValue)} at {(l.rateBps / 100).toFixed(2)}%</small></dt><dd>{usd(l.annual)}</dd></div>)}<div className="total2"><dt><b>Total annual premium</b></dt><dd>{usd(total)}</dd></div></dl>
          {pays.has("property") && a.sprinklers === "no" && (q.rates ?? BASE).noSprinklers > 0 && <p className="fine">The property rate is {pct(lines.find((l) => l.product === "property")!.rateBps)} instead of {pct((q.rates ?? BASE).property)} because there is no sprinkler system.</p>}</section>
        <div className="two"><section><h2 className="small">Covered</h2><ul className="dots">{yes.map((t) => <li key={t}>{t}</li>)}</ul></section><section><h2 className="small">Not covered</h2><ul className="dots">{no.map((t) => <li key={t}>{t}</li>)}</ul></section></div>
        <p className="note plain"><b>Deductible:</b> $1,000 per claim on property, commercial auto and cyber.</p>
        <p className="fine">Sample rates and terms. Not real insurance.</p>
    </Flow></Portal></>
  );
}
