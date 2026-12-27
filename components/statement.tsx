"use client";
import { useRef, useState } from "react";
import { money, niceDate, plural, type Calc } from "@/lib/pricing";
import type { Entry, Payment } from "@/lib/services";

const signed = (n: number) => (n > 0 ? "+" : "") + money(n);

export function plain(e: Entry): string {
  const c = e.calc as Calc | null;
  if (!c) return e.type === "refund" ? `We sent ${money(e.amount)} back to the card.` : `${money(-e.amount)} was received.`;
  if (c.kind === "charge") return `Cover from ${niceDate(c.from)}, for the ${plural(c.days, "day")} to ${niceDate(c.to)}.`;
  if (c.kind === "cancel") return `Cover ended ${niceDate(c.cancelOn)}, so you only pay for ${plural(c.usedDays, "day")}.`;
  const d = c.newDays - c.oldDays;
  return `Cover started ${plural(Math.abs(d), "day")} ${d > 0 ? "earlier" : "later"} than we recorded, so this ${d > 0 ? `adds ${money(e.amount)}` : `takes off ${money(-e.amount)}`}.`;
}

export function Statement({ ledger, payments, links }: { ledger: Entry[]; payments: Payment[]; links: { payment_id: string; entry_id: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Entry | null>(null);
  const show = (e: Entry) => { setOpen(e); if (!ref.current?.open) ref.current?.showModal(); };
  let run = 0;
  return (
    <>
      <ol className="statement">
        {ledger.map((e) => {
          run += e.amount;
          return (
            <li key={e.id} className={e.corrects_id ? "linked" : ""}>
              <button onClick={() => show(e)} aria-label={`${e.title}, ${money(e.amount)}. Open receipt`}>
                <time>{niceDate(e.created_at)}</time>
                <span className="what"><b>{e.title}</b><small>{plain(e)}</small></span>
                <span className={`amt ${e.amount < 0 ? "minus" : ""}`}>{signed(e.amount)}<small>Balance {money(run)}</small></span>
              </button>
            </li>
          );
        })}
      </ol>
      <dialog ref={ref} className="receipt" aria-label="Receipt" onClick={(ev) => ev.target === ref.current && ref.current?.close()}>
        {open && <Receipt e={open} ledger={ledger} payments={payments} links={links} show={show} close={() => ref.current?.close()} />}
      </dialog>
    </>
  );
}

const L = ({ a, b, strong }: { a: string; b: string; strong?: boolean }) => <div className={strong ? "l strong" : "l"}><dt>{a}</dt><dd>{b}</dd></div>;

function Receipt({ e, ledger, payments, links, show, close }: { e: Entry; ledger: Entry[]; payments: Payment[]; links: { payment_id: string; entry_id: string }[]; show: (e: Entry) => void; close: () => void }) {
  const c = e.calc as Calc | null;
  const own = payments.find((p) => p.id === e.payment_id);
  const settledBy = payments.filter((p) => p.status === "succeeded" && links.some((l) => l.entry_id === e.id && l.payment_id === p.id));
  const covers = own ? ledger.filter((l) => links.some((k) => k.payment_id === own.id && k.entry_id === l.id)) : [];
  const original = ledger.find((l) => l.id === e.corrects_id);
  const corrections = ledger.filter((l) => l.corrects_id === e.id);
  const source = own?.refund_of ? payments.find((p) => p.id === own.refund_of) : null;
  const Jump = ({ x }: { x: Entry }) => <button className="jump" onClick={() => show(x)}><span>{x.title}</span><span>{signed(x.amount)}</span></button>;
  return (
    <div className="paper">
      <p className="logo">The Insured</p>
      <h3>{e.title}</h3>
      <p className="when">Posted {niceDate(e.created_at)} by {e.actor}</p>
      <p className="say">{plain(e)}</p>
      <dl>
        {c?.kind === "charge" && <>
          <L a="Insured value" b={money(c.insuredValue)} />
          <L a="Yearly rate" b={`${(c.rateBps / 100).toFixed(2)}%`} />
          <L a="Yearly premium" b={money(c.annual)} />
          <L a="Days covered" b={`${c.days} of ${c.termDays}`} />
          <p className="sum">{money(c.annual)} × {c.days} ÷ {c.termDays}</p>
        </>}
        {c?.kind === "correction" && <>
          <L a="Yearly premium" b={money(c.annual)} />
          <L a={`Was from ${niceDate(c.oldFrom)}`} b={plural(c.oldDays, "day")} />
          <L a={`Now from ${niceDate(c.newFrom)}`} b={plural(c.newDays, "day")} />
          <p className="sum">{money(c.annual)} × {c.newDays} ÷ {c.termDays}</p>
          <L a="Should have been" b={money(c.newAmount)} />
          <L a="Already billed" b={money(-c.oldAmount)} />
        </>}
        {c?.kind === "cancel" && <>
          <L a="Yearly premium" b={money(c.annual)} />
          <L a="Days used" b={`${c.usedDays} of ${c.termDays}`} />
          <p className="sum">{money(c.annual)} × {c.usedDays} ÷ {c.termDays}</p>
          <L a="Cost of days used" b={money(c.earned)} />
          <L a="Already billed" b={money(-c.charged)} />
        </>}
        {own && <>
          <L a="Handled by" b={own.provider === "stripe" ? "Stripe (test mode)" : "Simulated"} />
          <L a="Reference" b={own.provider_ref ?? own.id} />
          {source && <L a="Back to payment" b={source.provider_ref ?? source.id} />}
        </>}
        <L strong a="Total" b={signed(e.amount)} />
      </dl>
      {e.reason && <p className="why">Reason: {e.reason}</p>}
      {original && <><h4>Original charge</h4><Jump x={original} /></>}
      {corrections.length > 0 && <><h4>Changed later by</h4>{corrections.map((x) => <Jump key={x.id} x={x} />)}</>}
      {covers.length > 0 && <><h4>This settled</h4>{covers.map((x) => <Jump key={x.id} x={x} />)}</>}
      {!own && <><h4>Settled by</h4>{settledBy.length ? settledBy.map((p) => { const x = ledger.find((l) => l.payment_id === p.id); return x && <Jump key={p.id} x={x} />; }) : <p className="why">Not settled yet</p>}</>}
      <button className="btn plum" onClick={close}>Close</button>
    </div>
  );
}
