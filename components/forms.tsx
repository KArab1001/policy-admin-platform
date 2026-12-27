"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { addCover, cancel, correct, issue } from "@/app/actions";
import { PRODUCTS, addDays, daysBetween, isDate, money, niceDate, plural, priceCancel, priceCharge, priceCorrection, termEnd, type ProductKey } from "@/lib/pricing";

export function Go({ children, className = "btn", disabled }: { children: React.ReactNode; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending || disabled}>{pending ? "Working…" : children}</button>;
}
const cents = (v: string) => Math.round(Number(v.replace(/[$,\s]/g, "")) * 100) || 0;
type Cov = { id: string; name: string; product: string; annual: number; billed: number; effective_date: string };
type Pol = { id: string; start: string; end: string; balance: number };

function Quote({ value, product, from, start, end }: { value: number; product: ProductKey; from: string; start: string; end: string }) {
  if (value < 100_000 || !isDate(from) || from < start || from >= end) return <p className="quote muted">Fill in the value and date to see the price.</p>;
  const c = priceCharge({ insuredValue: value, rateBps: PRODUCTS[product].rateBps, from, termStart: start, termEnd: end });
  return <p className="quote" aria-live="polite"><b>{money(c.amount)}</b><span>{money(c.annual)} a year, for {c.days} of {c.termDays} days</span></p>;
}

export function NewPolicy({ today }: { today: string }) {
  const [value, setValue] = useState("100,000"), [start, setStart] = useState(today);
  return (
    <form action={issue} className="card form">
      <label>Studio name<input name="business" required maxLength={80} /></label>
      <label>Owner<input name="owner" required maxLength={80} autoComplete="off" /></label>
      <label>Email<input name="email" type="email" required maxLength={120} placeholder="owner@example.com" autoComplete="off" /></label>
      <label>Value of fit-out, furniture and stock (USD)<input name="value" inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value)} /></label>
      <label>Cover starts<input name="start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
      {isDate(start) && <p className="hint">One-year policy, ending {niceDate(termEnd(start))}.</p>}
      <Quote value={cents(value)} product="studio" from={start} start={start} end={isDate(start) ? termEnd(start) : start} />
      <Go>Issue policy</Go>
    </form>
  );
}

export function AddCover({ policy, today }: { policy: Pol; today: string }) {
  const [value, setValue] = useState("20,000"), [product, setProduct] = useState<ProductKey>("device");
  const [from, setFrom] = useState(today >= policy.start && today < policy.end ? today : policy.start);
  return (
    <form action={addCover} className="form">
      <input type="hidden" name="policyId" value={policy.id} />
      <label>Type<select name="product" value={product} onChange={(e) => setProduct(e.target.value as ProductKey)}>
        {(["device", "stock"] as const).map((k) => <option key={k} value={k}>{PRODUCTS[k].label}</option>)}</select></label>
      <label>Name on the statement<input name="name" required maxLength={60} placeholder="LED facial bed" /></label>
      <label>Insured value (USD)<input name="value" inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value)} /></label>
      <label>Cover starts<input name="from" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      <Quote value={cents(value)} product={product} from={from} start={policy.start} end={policy.end} />
      <Go>Add cover</Go>
    </form>
  );
}

/** Move the date and see the money move, before anything is saved. */
export function Rewind({ policy, covers }: { policy: Pol; covers: Cov[] }) {
  const [cid, setCid] = useState(covers[0].id);
  const c = covers.find((x) => x.id === cid) ?? covers[0];
  const [from, setFrom] = useState(c.effective_date);
  const last = daysBetween(policy.start, policy.end) - 1;
  const valid = isDate(from) && from >= policy.start && from < policy.end;
  const x = valid ? priceCorrection({ annual: c.annual, billed: c.billed, oldFrom: c.effective_date, newFrom: from, termStart: policy.start, termEnd: policy.end }) : null;
  const moved = x && x.newDays !== x.oldDays;
  const after = policy.balance + (x?.amount ?? 0);
  return (
    <form action={correct} className="rewind">
      <input type="hidden" name="policyId" value={policy.id} />
      <div className="form row">
        <label>Cover<select name="coverageId" value={c.id} onChange={(e) => { setCid(e.target.value); setFrom(covers.find((k) => k.id === e.target.value)!.effective_date); }}>
          {covers.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
        <label>Correct start date<input name="from" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      </div>
      <input type="range" aria-label="Slide the start date" aria-valuetext={valid ? niceDate(from) : undefined} min={0} max={last} value={valid ? daysBetween(policy.start, from) : 0} onChange={(e) => setFrom(addDays(policy.start, Number(e.target.value)))} />
      <div className="ends"><span>{niceDate(policy.start)}</span><span>{niceDate(addDays(policy.end, -1))}</span></div>
      {!x ? <p className="note bad">Choose a date inside the policy.</p> : (
        <div className="shift" aria-live="polite">
          <div><small>Recorded</small><b>{money(x.oldAmount)}</b><span>{plural(x.oldDays, "day")} from {niceDate(x.oldFrom)}</span></div>
          <div className={moved ? "new" : ""}><small>Corrected</small><b>{money(x.newAmount)}</b><span>{plural(x.newDays, "day")} from {niceDate(x.newFrom)}</span></div>
          <div className="diff"><small>Difference</small><b>{x.amount > 0 ? "+" : ""}{money(x.amount)}</b>
            <span>{!moved ? "Move the date to see the change" : after > 0 ? `Customer will owe ${money(after)}` : after < 0 ? `${money(-after)} will be due back` : "Nothing will be owed"}</span></div>
        </div>
      )}
      <div className="form"><label>Reason (the customer sees this)<input name="reason" required maxLength={200} placeholder="Delivery note shows the laser arrived a week earlier" /></label></div>
      <Go disabled={!moved}>Save correction</Go>
    </form>
  );
}

export function Cancel({ policy, covers, today }: { policy: Pol; covers: Cov[]; today: string }) {
  const [on, setOn] = useState(today >= policy.start && today < policy.end ? today : policy.start);
  const valid = isDate(on) && on >= policy.start && on < policy.end;
  const credit = valid ? covers.reduce((n, c) => n + priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: on, termStart: policy.start, termEnd: policy.end }).amount, 0) : 0;
  const after = policy.balance + credit;
  return (
    <form action={cancel} className="form">
      <input type="hidden" name="policyId" value={policy.id} />
      <label>Cover ends on<input name="on" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={on} onChange={(e) => setOn(e.target.value)} /></label>
      <label>Reason<input name="reason" required maxLength={200} placeholder="Studio is closing" /></label>
      {valid && <p className="quote" aria-live="polite"><b>{money(-credit)} credit</b><span>{after < 0 ? `${money(-after)} to refund` : after > 0 ? `${money(after)} still to pay` : "Nothing left to settle"}. No cancellation fee.</span></p>}
      <Go className="btn danger" disabled={!valid}>Cancel policy</Go>
    </form>
  );
}
