import Link from "next/link";
import { Go } from "./ui";
import { basisOf, usd } from "@/lib/pricing";
import { copyQuote, nudge, sendQuote } from "@/app/actions";
import { canChange, type Me } from "@/lib/session";
import type { Quote } from "@/lib/sales";
import { niceDate } from "@/lib/pricing";
import { quoteLines, quoteTotal } from "@/lib/quote";

const REVIEW = { needed: "In underwriting", approved: "Approved by underwriting", declined: "Declined by underwriting", none: "" };
export function QuoteCards({ quotes, me }: { quotes: Quote[]; me: Me }) {
  const mine = me.role === "holder", cut = me.role === "broker" && me.user.role !== "assistant" ? me.user.commission_bps : 0;
  return <div className="cards">{quotes.map((q) => {
    const done = q.step >= 3, total = quoteTotal(q);
    return <article key={q.id} className="card"><div><h2 className="small">{q.label === "Quote" ? `Quote ${q.number}` : q.label}</h2>{done ? <><p className="big">{usd(total)}</p><p className="sub">annual premium</p></> : <p className="sub">Incomplete: {["business address", "coverage", "limits and values"][q.step]}</p>}</div>
      {done && <ul className="rows">{quoteLines(q).map((l) => <li key={l.product}><span>{l.name}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></span><b>{usd(l.annual)}</b></li>)}</ul>}
      <div className="foot">{q.review !== "none" && <p className={`tag ${q.review === "needed" ? "pending" : q.review === "approved" ? "succeeded" : "failed"}`}>{REVIEW[q.review]}</p>}
        {done && <p className="fine">Valid until {niceDate(q.expires_on!)}</p>}{done && cut > 0 && <p className="earn">Commission {usd(Math.round((total * cut) / 10000))}</p>}
        <Link className={mine || !done ? "btn" : "btn line"} href={`/quote/${q.id}`}>{done ? "Open" : "Continue"}</Link>
        {!mine && canChange(me) && <form action={done ? sendQuote : nudge}><input type="hidden" name="quoteId" value={q.id} /><Go className={done ? "btn" : "btn line"}>{done ? "Email" : "Remind"}</Go></form>}
        {q.step >= 2 && <details><summary>Duplicate this quote</summary><form action={copyQuote} className="stack"><input type="hidden" name="quoteId" value={q.id} /><label>Quote name<input name="label" required maxLength={60} placeholder="With general liability" /></label><Go className="btn line">Copy</Go></form></details>}</div></article>;
  })}</div>;
}
