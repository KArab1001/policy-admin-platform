"use client";
import { useState } from "react";
import Link from "next/link";
import { addCover, cancel, changeStart } from "@/app/actions";
import { Go } from "./ui";
import { PRODUCTS, addDays, daysBetween, isDate, money, niceDate, plural, priceCancel, priceCharge, priceCorrection } from "@/lib/pricing";

export type Cov = { id: string; name: string; product: string; annual: number; billed: number; effective_date: string };
export type Pol = { id: string; start: string; rated: string; end: string; balance: number };

/** Move the date and see the money move, before anything is saved. */
export function StartDate({ policy, covers, today, back, error, limit, paid }: { policy: Pol; covers: Cov[]; today: string; back: string; error?: string; limit: number; paid: number }) {
  const extras = covers.filter((c) => c.effective_date !== policy.start || c.product === "device" || c.product === "stock").filter((c) => c.product !== "studio");
  const alone = extras.filter((c) => c.effective_date !== policy.start);
  const [target, setTarget] = useState(alone[0]?.id ?? "policy");
  const whole = target === "policy", one = covers.find((c) => c.id === target);
  const old = whole ? policy.start : one!.effective_date;
  const [from, setFrom] = useState(old);
  const min = whole ? addDays(policy.rated, -limit) : policy.start;
  const pick = (t: string) => { setTarget(t); setFrom(t === "policy" ? policy.start : covers.find((c) => c.id === t)!.effective_date); };
  const valid = isDate(from) && from >= min && from < policy.end;
  const moving = whole ? covers.filter((c) => c.effective_date === policy.start || c.effective_date < from) : [one!];
  const changes = valid ? moving.map((c) => ({ c, x: priceCorrection({ annual: c.annual, billed: c.billed, oldFrom: c.effective_date, newFrom: from, termStart: policy.rated, termEnd: policy.end }) })) : [];
  const total = changes.reduce((n, k) => n + k.x.amount, 0), days = valid ? daysBetween(from, old) : 0, past = from < old && from < today;
  const week = addDays(old, -14), grid = Array.from({ length: 21 }, (_, i) => addDays(week, i));
  return (
    <div className="split">
      <section className="panel" aria-live="polite">
        <span className="brand">Poise</span>
        <div><p className="soft">{total < 0 ? "To give back" : "Extra to pay"}</p><p className="huge">{money(Math.abs(total))}</p><p>{days === 0 ? "Pick a new date to see the difference" : `for ${plural(Math.abs(days), "day")} ${days > 0 ? "more" : "less"} cover`}</p></div>
        {days !== 0 && valid && <div><div className="shiftbar"><i className={days > 0 ? "more" : "less"} style={{ width: `${Math.min(45, 6 + Math.abs(days) * 1.6)}%` }} /></div><div className="ends"><span>{niceDate(days > 0 ? from : old)}</span><span>{niceDate(policy.end)}</span></div><p className="soft small">{days > 0 ? "Orange is the time being added." : "Striped is the time being taken off."} It's drawn larger than real life so you can see it.</p></div>}
        <dl className="lines"><div><dt>Paid so far</dt><dd>{money(paid)}</dd></div>{changes.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{money(c.annual)} × {x.newDays} ÷ {x.termDays} days, less {money(x.oldAmount)} billed</small></dt><dd>{x.amount > 0 ? "+" : ""}{money(x.amount)}</dd></div>)}</dl>
      </section>
      <main className="pane">
        <nav className="wide"><Link href={back}>Back</Link></nav>
        <form action={changeStart} className="ask">
          <input type="hidden" name="policyId" value={policy.id} />
          <div><h1>When should it have started?</h1><p className="sub">We have {niceDate(old)}. Pick the right day and we'll work out the difference.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          {alone.length > 0 ? <fieldset className="opts"><legend>What has the wrong date?</legend>{[...alone.map((c) => [c.id, c.name, c.effective_date]), ["policy", "The whole policy", policy.start]].map(([k, t, d]) => <label key={k} className={target === k ? "on" : ""}><input type="radio" name="target" value={k} checked={target === k} onChange={() => pick(k)} /><span>{t}<small>Started {niceDate(d)}</small></span></label>)}</fieldset> : <input type="hidden" name="target" value="policy" />}
          <fieldset className="cal"><legend>Pick a day</legend><div>{grid.map((d) => { const off = d < min || d >= policy.end; return <button type="button" key={d} disabled={off} aria-pressed={d === from} className={`${d === from ? "on" : ""} ${d === old ? "old" : ""}`} onClick={() => setFrom(d)}><small>{new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</small>{Number(d.slice(8))}</button>; })}</div></fieldset>
          <label>Or type it<input name="from" type="date" required min={min} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>What shows the right date?<input name="reason" required maxLength={200} placeholder="Delivery note for the laser" /></label>
          {past && <label className="tick"><input type="checkbox" name="noLosses" required /><span><b>Nothing was damaged, lost or stolen in those days</b>We have to ask, because the new date covers days that have already passed.</span></label>}
          <div><Go disabled={!valid || days === 0}>{total > 0 ? `Add ${money(total)} and correct it` : "Correct the date"}</Go><p className="fine">The first bill stays on the statement. This is added as a new line.</p></div>
        </form>
      </main>
    </div>
  );
}

export function AddCover({ policy, today, back, error }: { policy: Pol; today: string; back: string; error?: string }) {
  const [value, setValue] = useState("20,000"), [product, setProduct] = useState<"device" | "stock">("device");
  const first = today > policy.start ? today : policy.start;
  const [from, setFrom] = useState(first);
  const v = Math.round(Number(value.replace(/[$,\s]/g, "")) * 100) || 0, ok = v >= 100_000 && isDate(from) && from >= policy.start && from < policy.end;
  const c = ok ? priceCharge({ insuredValue: v, rateBps: PRODUCTS[product].rateBps, from, termStart: policy.rated, termEnd: policy.end }) : null;
  return (
    <div className="split">
      <section className="panel" aria-live="polite"><span className="brand">Poise</span><div><p className="soft">Extra to pay</p><p className="huge">{c ? money(c.amount) : "$0.00"}</p>{c && <p>for the {plural(c.days, "day")} left on the policy</p>}</div>
        {c && <dl className="lines"><div><dt>Price for a full year</dt><dd>{money(c.annual)}</dd></div><div><dt>Days covered</dt><dd>{c.days} of {c.termDays}</dd></div><div><dt>Ends with the policy</dt><dd>{niceDate(policy.end)}</dd></div></dl>}</section>
      <main className="pane"><nav className="wide"><Link href={back}>Back</Link></nav>
        <form action={addCover} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          <div><h1>What did you buy?</h1><p className="sub">You only pay for the days left on your policy.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Type<select name="product" value={product} onChange={(e) => setProduct(e.target.value as "device")}><option value="device">Treatment equipment</option><option value="stock">Extra stock</option></select></label>
          <label>What is it?<input name="name" required maxLength={60} placeholder="LED facial bed" /></label>
          <label>Cost of a new one (USD)<input name="value" required inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <label>Cover starts<input name="from" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <Go disabled={!c}>{c ? `Add it for ${money(c.amount)}` : "Add it"}</Go></form></main>
    </div>
  );
}

export function Cancel({ policy, covers, today, back, error }: { policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  const [on, setOn] = useState(today > policy.start ? today : policy.start);
  const ok = isDate(on) && on >= policy.start && on < policy.end;
  const lines = ok ? covers.map((c) => ({ c, x: priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: on, termStart: policy.rated, termEnd: policy.end }) })) : [];
  const after = policy.balance + lines.reduce((n, l) => n + l.x.amount, 0);
  return (
    <div className="split">
      <section className="panel" aria-live="polite"><span className="brand">Poise</span><div><p className="soft">{after > 0 ? "Still to pay" : "Back to the card"}</p><p className="huge">{money(Math.abs(after))}</p><p>No cancellation fee</p></div>
        <dl className="lines">{lines.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{plural(x.usedDays, "day")} used, costing {money(x.earned)}</small></dt><dd>{money(x.amount)}</dd></div>)}</dl></section>
      <main className="pane"><nav className="wide"><Link href={back}>Back</Link></nav>
        <form action={cancel} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          <div><h1>When should cover end?</h1><p className="sub">You get back every day you don't use. That day itself isn't covered or charged.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Cover ends on<input name="on" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={on} onChange={(e) => setOn(e.target.value)} /></label>
          <label>Reason<input name="reason" required maxLength={200} placeholder="Moving to a new studio" /></label>
          <p className="note plain">After {ok ? niceDate(on) : "that day"}, a fire or theft won't be covered.</p>
          <Go className="btn line" disabled={!ok}>Cancel the policy</Go></form></main>
    </div>
  );
}
