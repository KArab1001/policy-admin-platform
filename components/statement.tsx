"use client";
import { Brand } from "./brand";
import { useRef, useState } from "react";
import { basisOf, money, usd, niceDate, plural, type Calc } from "@/lib/pricing";
import { owed, plain, verb } from "@/lib/explain";
import type { Entry, Payment } from "@/lib/services";

const signed = (e: Entry) => `${verb(e)} ${money(Math.abs(e.amount))}`;

export function Statement({ open: due = [], ledger, payments, links, products, policy }: { open?: string[]; policy: { start: string; end: string }; ledger: Entry[]; payments: Payment[]; links: { payment_id: string; entry_id: string }[]; products: Record<string, string> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Entry | null>(null);
  const show = (e: Entry) => { setOpen(e); if (!ref.current?.open) ref.current?.showModal(); };
  let run = 0;
  return (
    <>
      <div className="cols4" aria-hidden="true"><span>Date</span><span>Description</span><span>Amount</span><span>Balance</span></div>
      <ol className="statement">
        {ledger.map((e) => {
          run += e.amount;
          return (
            <li key={e.id} className={e.corrects_id ? "linked" : ""}>
              <button onClick={() => show(e)} aria-label={`${e.title}. ${signed(e)}. ${look(e)}`}>
                <time>{niceDate(e.created_at)}</time>
                <span className="what"><b>{e.title}{due.includes(e.id) && <i className="tag pending">Unpaid</i>}</b><small>{plain(e)}</small><u>{look(e)}</u></span>
                <span className="amt">{money(Math.abs(e.amount))}<small>{verb(e)}</small></span><span className="bal">{run < 0 ? owed(run) : <><span className="word">Balance </span>{money(run)}</>}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <dialog ref={ref} className="receipt" aria-label="Statement line" onClick={(ev) => ev.target === ref.current && ref.current?.close()}>
        {open && <Receipt e={open} ledger={ledger} payments={payments} links={links} products={products} policy={policy} show={show} close={() => ref.current?.close()} />}
      </dialog>
    </>
  );
}

/** A payment or refund has no calculation behind it, only its details. */
const look = (e: Entry) => (e.calc ? "Calculation" : "Details");
const L = ({ a, b, strong }: { a: string; b: string; strong?: boolean }) => <div className={strong ? "l strong" : "l"}><dt>{a}</dt><dd>{b}</dd></div>;

function Receipt({ e, ledger, payments, links, products, policy, show, close }: { policy: { start: string; end: string }; e: Entry; ledger: Entry[]; payments: Payment[]; links: { payment_id: string; entry_id: string }[]; products: Record<string, string>; show: (e: Entry) => void; close: () => void }) {
  const c = e.calc as Calc | null;
  const own = payments.find((p) => p.id === e.payment_id);
  const settledBy = payments.filter((p) => p.status === "succeeded" && links.some((l) => l.entry_id === e.id && l.payment_id === p.id));
  const covers = own ? ledger.filter((l) => links.some((k) => k.payment_id === own.id && k.entry_id === l.id)) : [];
  const original = ledger.find((l) => l.id === e.corrects_id);
  const corrections = ledger.filter((l) => l.corrects_id === e.id);
  const source = own?.refund_of ? payments.find((p) => p.id === own.refund_of) : null;
  const Jump = ({ x }: { x: Entry }) => <button className="jump" onClick={() => show(x)}><span>{x.title}</span><span>{signed(x)}</span></button>;
  return (
    <div className="paper">
      <Brand tag="" />
      <h3>{e.title}</h3>
      <p className="when">Posted {niceDate(e.created_at)} by {e.actor}</p>
      <p className="say">{plain(e)}</p>
      <dl>
        {c?.kind === "charge" && <>
          <L a={basisOf(products[e.coverage_id ?? ""])} b={usd(c.insuredValue)} />
          <L a="Annual rate" b={`${(c.rateBps / 100).toFixed(2)}%`} />
          <L a="Annual premium" b={usd(c.annual)} />
          <L a="Days in force" b={`${c.days} of ${c.termDays}`} />
          <p className="sum">{usd(c.annual)} × {c.days} ÷ {c.termDays}</p>
        </>}
        {c?.kind === "correction" && <>
          <L a="Annual premium" b={usd(c.annual)} />
          <L a={`Was from ${niceDate(c.oldFrom)}`} b={plural(c.oldDays, "day")} />
          <L a={`Now from ${niceDate(c.newFrom)}`} b={plural(c.newDays, "day")} />
          <p className="sum">{usd(c.annual)} × {c.newDays} ÷ {c.termDays}</p>
          <L a="Corrected premium" b={money(c.newAmount)} />
          <L a="Already billed" b={money(-c.oldAmount)} />
        </>}
        {c?.kind === "cancel" && <>
          <L a="Annual premium" b={usd(c.annual)} />
          <L a="Days in force" b={`${c.usedDays} of ${c.termDays}`} />
          <p className="sum">{usd(c.annual)} × {c.usedDays} ÷ {c.termDays}</p>
          <L a="Earned premium" b={money(c.earned)} />
          <L a="Already billed" b={money(-c.charged)} />
        </>}
        {own && <>
          <L a="Processor" b={own.provider === "stripe" ? "Stripe (test mode)" : "Simulated"} />
          <L a="Reference" b={own.provider_ref ?? own.id} />
          {source && <L a="Original payment" b={source.provider_ref ?? source.id} />}
        </>}
        <L strong a={verb(e)} b={money(Math.abs(e.amount))} />
      </dl>
      {e.reason && <p className="why">Reason: {e.reason}</p>}
      {original && <><h4>Original charge</h4><Jump x={original} /></>}
      {corrections.length > 0 && <><h4>Adjusted by</h4>{corrections.map((x) => <Jump key={x.id} x={x} />)}</>}
      {covers.length > 0 && <><h4>Applied to</h4>{covers.map((x) => <Jump key={x.id} x={x} />)}</>}
      {!own && <><h4>{e.amount < 0 ? "Refund" : "Paid by"}</h4>{settledBy.length ? settledBy.map((p) => { const x = ledger.find((l) => l.payment_id === p.id); return x && <Jump key={p.id} x={x} />; }) : <p className="why">{e.amount < 0 ? "None issued" : "Unpaid"}</p>}</>}
      <button className="btn" onClick={close}>Close</button>
    </div>
  );
}
