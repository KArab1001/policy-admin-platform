import Link from "next/link";
import { redirect } from "next/navigation";
import { StepForm, YearOf } from "@/components/quote-form";
import { BASE, basisOf, pct, usd } from "@/lib/pricing";
import { Go } from "@/components/ui";
import { photoFor } from "@/components/photo";
import { Flow } from "@/components/flow";
import { brokerQuoteDone, buy, issue } from "@/app/actions";
import { canChange, canSee, home, requireMe } from "@/lib/session";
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
  if (step < 4) return <StepForm key={step} client={me.role !== "holder"} rates={await liveRates()} blocked={step === 2 ? await blockedIn(q.answers.state) : []} q={{ id, business: q.business, trade: q.trade, answers: q.answers }} step={step} today={today()} error={sp.error} back={step === 1 ? exit : `/quote/${id}?step=${step - 1}`} />;

  const a = q.answers, lines = quoteLines(q), total = quoteTotal(q);
  const late = a.start! < today() || q.expires_on! < today();
  const [last] = q.policy_id ? await query("select status from payments where policy_id=$1 order by created_at desc limit 1", [q.policy_id]) : [];
  const pays = new Set(lines.map((l) => l.product)), yes: string[] = [], no: string[] = ["Wear and tear"];
  if (pays.has("property")) { yes.push("Fire, smoke, theft and burst pipes at your premises"); no.push("Floods and earthquakes"); }
  if (pays.has("liability")) yes.push("Claims by customers or the public"); else no.push("Claims by customers or the public");
  if (pays.has("auto")) yes.push(`Crashes, theft and damage: ${a.vehicleName}`); else no.push("Vehicles you use for work");
  if (pays.has("workers")) yes.push("Staff who are hurt at work"); else no.push("Staff who are hurt at work");
  if (pays.has("cyber")) yes.push("Hacks and data leaks"); else no.push("Hacks and data leaks");
  return (
    <Flow className="wide" photo={photoFor(q.trade)} home={exit} line={me.role === "holder" ? "Your quote is ready" : `Quote for ${q.business}`} links={<><Link href={`/quote/${id}?step=3`}>{me.role === "holder" ? "Change my answers" : "Change the answers"}</Link><Link href={exit}>{me.role === "holder" ? "Save for later" : "Close"}</Link></>} slip={<>
        <div><p className="soft">Quote {q.number} for {q.business}</p><p className="huge" data-total={total}>{usd(total)}</p><p>for a year, about ${(total / 36500).toFixed(2)} a day</p></div>
        <div><YearOf lines={lines} /><div className="ends"><span>{niceDate(a.start!)}</span><span>{niceDate(termEnd(a.start!))}</span></div></div>
        <dl className="lines"><div><dt>Price held until</dt><dd>{niceDate(q.expires_on!)}</dd></div></dl>
        <div className="end">
          {q.review === "needed" ? <p className="note plain">You told us about a past claim, so an underwriter is checking this quote. You can buy it once they approve it.</p>
            : q.review === "declined" ? <p className="note plain">Our underwriter can't offer this cover.</p>
            : late ? <Link className="btn" href={`/quote/${id}?step=3`}>Choose a new start date</Link>
            : me.role === "holder" ? <form action={buy} className="stack"><input type="hidden" name="quoteId" value={id} /><Agree>I agree to the <Doc to="terms">terms</Doc>, and I've read the <Doc to="policy">policy wording</Doc> and <Doc to="refunds">refund rules</Doc>.</Agree><Go className="btn">{`Buy and pay ${usd(total)}`}</Go></form>
            : <>{canChange(me) && <form action={issue} className="stack"><input type="hidden" name="quoteId" value={id} /><Agree>My client has seen and agreed to the <Doc to="terms">terms</Doc> and <Doc to="policy">policy wording</Doc>.</Agree><Go className="btn">{`Issue policy and bill ${usd(total)}`}</Go></form>}
              {me.role === "broker" && <form action={brokerQuoteDone}><input type="hidden" name="quoteId" value={id} /><Go className="btn line">Save and go to the client</Go></form>}</>}
          <p className="soft small">{me.role === "holder" ? "You'll get your certificate as soon as the payment goes through." : canChange(me) ? "Issuing starts the policy now. The client sees the bill and pays it from their own account." : "Assistants can prepare quotes. The owner or an agent issues them."}</p></div></>}>
        {sp.error && <p className="note bad" role="alert">{sp.error}</p>}
        {!sp.error && last?.status === "failed" && <p className="note bad">The last card was declined. Nothing was taken.</p>}
        <section><h1 className="mid">How we got to {usd(total)}</h1><div className="scroll"><table><thead><tr><th scope="col">Cover</th><th scope="col" className="r">Based on</th><th scope="col" className="r">Yearly rate</th><th scope="col" className="r">Price</th></tr></thead>
          <tbody>{lines.map((l) => <tr key={l.product}><th scope="row">{l.name}</th><td className="r">{usd(l.insuredValue)}<small className="under">{basisOf(l.product)}</small></td><td className="r">{(l.rateBps / 100).toFixed(2)}%</td><td className="r"><b>{usd(l.annual)}</b></td></tr>)}</tbody>
          <tfoot><tr><th scope="row">Total for the year</th><td /><td /><td className="r"><b>{usd(total)}</b></td></tr></tfoot></table></div>
          {pays.has("property") && a.sprinklers === "no" && (q.rates ?? BASE).noSprinklers > 0 && <p className="fine">Property costs {pct(lines.find((l) => l.product === "property")!.rateBps)} instead of {pct((q.rates ?? BASE).property)} because there are no sprinklers.</p>}</section>
        <div className="two"><section><h2 className="small">It pays out for</h2><ul className="dots">{yes.map((t) => <li key={t}>{t}</li>)}</ul></section><section><h2 className="small">It doesn't pay out for</h2><ul className="dots">{no.map((t) => <li key={t}>{t}</li>)}</ul></section></div>
        <p className="note plain"><b>You pay the first $1,000 of a property, vehicle or cyber claim.</b> For example, if $9,000 of stock is stolen, we pay $8,000.</p>
        <p className="fine">Sample prices and terms for a work trial. This isn't real insurance.</p>
    </Flow>
  );
}
