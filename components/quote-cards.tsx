import Link from "next/link";
import { Go } from "./ui";
import { basisOf, usd } from "@/lib/pricing";
import { copyQuote, nudge, sendQuote } from "@/app/actions";
import { canChange, type Me } from "@/lib/session";
import type { Quote } from "@/lib/sales";
import { niceDate } from "@/lib/pricing";
import { linesFor, totalFor } from "@/lib/quote";

const REVIEW = { needed: "Waiting for an underwriter", approved: "Approved by an underwriter", declined: "Declined by an underwriter", none: "" };
export function QuoteCards({ quotes, me }: { quotes: Quote[]; me: Me }) {
  const mine = me.role === "holder", cut = me.role === "broker" && me.user.role !== "assistant" ? me.user.commission_bps : 0;
  return <div className="cards">{quotes.map((q) => {
    const done = q.step >= 3, total = totalFor(q.answers);
    return <article key={q.id} className="card"><div><h2 className="small">{q.label === "Quote" ? `Quote ${q.number}` : q.label}</h2>{done ? <><p className="big">{usd(total)}</p><p className="sub">a year, about ${(total / 36500).toFixed(2)} a day</p></> : <p className="sub">Stopped at {["where the business is", "choosing cover", "adding values"][q.step]}</p>}</div>
      {done && <ul className="rows">{linesFor(q.answers).map((l) => <li key={l.product}><span>{l.name}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></span><b>{usd(l.annual)}</b></li>)}</ul>}
      <div className="foot">{q.review !== "none" && <p className={`tag ${q.review === "needed" ? "pending" : q.review === "approved" ? "succeeded" : "failed"}`}>{REVIEW[q.review]}</p>}
        {done && <p className="fine">Price held until {niceDate(q.expires_on!)}</p>}{done && cut > 0 && <p className="earn">You earn {usd(Math.round((total * cut) / 10000))} if they choose this</p>}
        <Link className={mine ? "btn" : "btn line"} href={`/quote/${q.id}`}>{done ? (mine ? "Look and buy" : "Open it") : mine ? "Carry on" : "Finish it for them"}</Link>
        {!mine && canChange(me) && <form action={done ? sendQuote : nudge}><input type="hidden" name="quoteId" value={q.id} /><Go className="btn">{done ? "Email it to them" : "Email a link to finish"}</Go></form>}
        {q.step >= 2 && <details><summary>Make another version</summary><form action={copyQuote} className="stack"><input type="hidden" name="quoteId" value={q.id} /><label>Name it<input name="label" required maxLength={60} placeholder="With general liability" /></label><Go className="btn line">Copy and change it</Go></form></details>}</div></article>;
  })}</div>;
}
