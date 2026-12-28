"use client";
import { useState } from "react";
import Link from "next/link";
import { addCover, cancel, changeCover, changeStart } from "@/app/actions";
import { Go } from "./ui";
import { Flow } from "./flow";
import { PRODUCTS, basisOf, isProduct, addDays, daysBetween, isDate, money, niceDate, plural, priceCancel, priceCharge, priceCorrection, usd, type ProductKey, type Rates } from "@/lib/pricing";

export type Cov = { id: string; name: string; product: string; annual: number; billed: number; effective_date: string; ended_on: string | null; replaces: string | null; insured_value: number; rate_bps: number };
export type Pol = { id: string; start: string; rated: string; end: string; balance: number };

/** Move the date and see the money move, before anything is saved. */
export function StartDate({ policy, covers, today, back, error, limit, paid }: { policy: Pol; covers: Cov[]; today: string; back: string; error?: string; limit: number; paid: number }) {
  const alone = covers.filter((c) => c.effective_date !== policy.start && !c.ended_on && !c.replaces);
  // Cover that was replaced or removed on the day it began never ran, so it doesn't move.
  const ran = covers.filter((c) => c.ended_on !== c.effective_date), firstChange = ran.map((c) => c.ended_on).filter((d) => d !== null).sort()[0];
  const [target, setTarget] = useState(alone[0]?.id ?? "policy");
  const whole = target === "policy", one = covers.find((c) => c.id === target);
  const old = whole ? policy.start : one!.effective_date;
  const [from, setFrom] = useState(old);
  const stop = whole && firstChange ? firstChange : policy.end, min = whole ? addDays(policy.rated, -limit) : policy.start;
  const pick = (t: string) => { setTarget(t); setFrom(t === "policy" ? policy.start : covers.find((c) => c.id === t)!.effective_date); };
  const valid = isDate(from) && from >= min && from < stop;
  const moving = whole ? ran.filter((c) => c.effective_date === policy.start || c.effective_date < from) : [one!];
  const changes = valid ? moving.map((c) => ({ c, x: priceCorrection({ annual: c.annual, billed: c.billed, oldFrom: c.effective_date, newFrom: from, termStart: policy.rated, termEnd: policy.end, to: c.ended_on ?? undefined }) })) : [];
  const total = changes.reduce((n, k) => n + k.x.amount, 0), days = valid ? daysBetween(from, old) : 0, past = from < old && from < today;
  const week = addDays(old, -14), grid = Array.from({ length: 21 }, (_, i) => addDays(week, i));
  return (
    <Flow photo="auto" home={back} links={<Link href={back}>Back</Link>} slip={<>
        <div><p className="soft">{total < 0 ? "To give back" : "Extra to pay"}</p><p className="huge">{money(Math.abs(total))}</p><p>{days === 0 ? "Pick a new date to see the difference" : `for ${plural(Math.abs(days), "day")} ${days > 0 ? "more" : "less"} cover`}</p></div>
        {days !== 0 && valid && <div><div className="shiftbar"><i className={days > 0 ? "more" : "less"} style={{ width: `${Math.min(45, 6 + Math.abs(days) * 1.6)}%` }} /></div><div className="ends"><span>{niceDate(days > 0 ? from : old)}</span><span>{niceDate(policy.end)}</span></div><p className="soft small">{days > 0 ? "Dark is the time being added." : "Striped is the time being taken off."} It's drawn larger than real life so you can see it.</p></div>}
        <dl className="lines"><div><dt>Paid so far</dt><dd>{money(paid)}</dd></div>{changes.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{money(c.annual)} × {x.newDays} ÷ {x.termDays} days, less {money(x.oldAmount)} billed</small></dt><dd>{x.amount > 0 ? "+" : ""}{money(x.amount)}</dd></div>)}</dl>
      </>}>
        <form action={changeStart} className="ask">
          <input type="hidden" name="policyId" value={policy.id} />
          <div><h1>When should it have started?</h1><p className="sub">We have {niceDate(old)}. Pick the right day.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          {alone.length > 0 ? <fieldset className="opts"><legend>What has the wrong date?</legend>{[...alone.map((c) => [c.id, c.name, c.effective_date]), ["policy", "The whole policy", policy.start]].map(([k, t, d]) => <label key={k} className={target === k ? "on" : ""}><input type="radio" name="target" value={k} checked={target === k} onChange={() => pick(k)} /><span>{t}<small>Started {niceDate(d)}</small></span></label>)}</fieldset> : <input type="hidden" name="target" value="policy" />}
          <fieldset className="cal"><legend>Pick a day</legend><div>{grid.map((d) => { const off = d < min || d >= stop; return <button type="button" key={d} disabled={off} aria-pressed={d === from} className={`${d === from ? "on" : ""} ${d === old ? "old" : ""}`} onClick={() => setFrom(d)}><small>{new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</small>{Number(d.slice(8))}</button>; })}</div></fieldset>
          <label>Or type it<input name="from" type="date" required min={min} max={addDays(stop, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>What shows the right date?<input name="reason" required maxLength={200} placeholder="Purchase receipt for the van" /></label>
          {past && <label className="tick"><input type="checkbox" name="noLosses" required /><span><b>Nothing was damaged, lost or stolen in those days</b>We have to ask, because the new date covers days that have already passed.</span></label>}
          <div><Go disabled={!valid || days === 0}>{total > 0 ? `Add ${money(total)} and correct it` : "Correct the date"}</Go><p className="fine">The first bill stays on the statement. This is added as a new line.</p></div>
        </form>
    </Flow>
  );
}

const toCents = (s: string) => Math.round(Number(s.replace(/[$,\s]/g, "")) * 100) || 0;
const START: Record<ProductKey, string> = { property: "120,000", liability: "1,000,000", auto: "40,000", workers: "200,000", cyber: "250,000" };
export function AddCover({ policy, covers, today, back, error, kind, rates }: { rates: Rates; kind?: string; policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  // A policy can list many vehicles, but only one of everything else.
  const kinds = (Object.keys(PRODUCTS) as ProductKey[]).filter((k) => k === "auto" || !covers.some((c) => c.product === k && !c.ended_on));
  const wanted = kinds.find((k) => k === kind) ?? "auto";
  const [product, setProduct] = useState<ProductKey>(wanted), [value, setValue] = useState(START[wanted]);
  const first = today > policy.start ? today : policy.start;
  const [from, setFrom] = useState(first);
  const v = toCents(value), ok = v >= 100_000 && v <= 500_000_000 && isDate(from) && from >= policy.start && from < policy.end;
  const c = ok ? priceCharge({ insuredValue: v, rateBps: rates[product], from, termStart: policy.rated, termEnd: policy.end }) : null;
  return (
    <Flow photo="van" home={back} links={<Link href={back}>Back</Link>} slip={<><div><p className="soft">Extra to pay</p><p className="huge">{c ? money(c.amount) : "$0.00"}</p>{c && <p>for the {plural(c.days, "day")} left on the policy</p>}</div>
        {c && <dl className="lines"><div><dt>Price for a full year</dt><dd>{money(c.annual)}</dd></div><div><dt>Days covered</dt><dd>{c.days} of {c.termDays}</dd></div><div><dt>Ends with the policy</dt><dd>{niceDate(policy.end)}</dd></div></dl>}</>}>
        <form action={addCover} className="ask"><input type="hidden" name="rate" value={rates[product]} /><input type="hidden" name="policyId" value={policy.id} />
          <div><h1>What do you want to add?</h1><p className="sub">You only pay for the days left on your policy.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Kind of insurance<select name="product" value={product} onChange={(e) => { const k = e.target.value as ProductKey; setProduct(k); setValue(START[k]); }}>{kinds.map((k) => <option key={k} value={k}>{PRODUCTS[k].label}</option>)}</select></label>
          {product === "auto" && <label>Which vehicle?<input name="name" required maxLength={60} placeholder="Delivery van" /></label>}
          <label>{product === "property" ? "Cost to replace what's inside" : PRODUCTS[product].basis} (USD)<input name="value" required inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <label>Cover starts<input name="from" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <Go disabled={!c}>{c ? `Add it for ${money(c.amount)}` : "Add it"}</Go></form>
    </Flow>
  );
}

/** Raise, lower or remove one cover from a day onwards. */
export function ChangeCover({ policy, covers, today, back, error }: { policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  const live = covers.filter((c) => !c.ended_on);
  const [target, setTarget] = useState(live[0].id), c = live.find((x) => x.id === target)!;
  const first = c.effective_date > today ? c.effective_date : today, dollars = (n: number) => (n / 100).toLocaleString("en-US");
  const [mode, setMode] = useState<"amount" | "remove">("amount"), [value, setValue] = useState(dollars(c.insured_value)), [from, setFrom] = useState(first);
  const pick = (x: Cov) => { setTarget(x.id); setValue(dollars(x.insured_value)); setFrom(x.effective_date > today ? x.effective_date : today); };
  const v = toCents(value), removing = mode === "remove", basis = isProduct(c.product) ? PRODUCTS[c.product].basis : basisOf(c.product);
  const dated = isDate(from) && from >= first && from < policy.end, ok = dated && (removing ? live.length > 1 : v >= 100_000 && v <= 500_000_000 && v !== c.insured_value);
  const old = ok ? priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: from, termStart: policy.rated, termEnd: policy.end }) : null;
  const next = ok && !removing ? priceCharge({ insuredValue: v, rateBps: c.rate_bps, from, termStart: policy.rated, termEnd: policy.end }) : null;
  const net = (old?.amount ?? 0) + (next?.amount ?? 0);
  return (
    <Flow photo="desk" home={back} links={<Link href={back}>Back</Link>} slip={<><div><p className="soft">{net < 0 ? "To give back" : "Extra to pay"}</p><p className="huge">{money(Math.abs(net))}</p><p>{old ? `for the ${plural(daysBetween(from, policy.end), "day")} left on the policy` : removing ? "Choose a day to see the difference" : "Change the amount to see the difference"}</p></div>
        {old && <dl className="lines"><div><dt>{removing ? c.name : "Old amount"}<small>{plural(old.usedDays, "day")} used, the rest is credited</small></dt><dd>{money(old.amount)}</dd></div>{next && <div><dt>New amount<small>{money(next.annual)} × {next.days} ÷ {next.termDays} days</small></dt><dd>+{money(next.amount)}</dd></div>}</dl>}</>}>
        <form action={changeCover} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          <div><h1>What should change?</h1><p className="sub">Only the days from the change onwards are priced again.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <fieldset className="opts"><legend>Which cover?</legend>{live.map((x) => <label key={x.id} className={x.id === target ? "on" : ""}><input type="radio" name="coverageId" value={x.id} checked={x.id === target} onChange={() => pick(x)} /><span>{x.name}<small>{basisOf(x.product)} {usd(x.insured_value)}</small></span></label>)}</fieldset>
          <fieldset className="opts"><legend>What do you want to do?</legend>{([["amount", "Change the amount"], ["remove", "Remove it"]] as const).map(([k, t]) => <label key={k} className={mode === k ? "on" : ""}><input type="radio" name="mode" value={k} checked={mode === k} disabled={k === "remove" && live.length < 2} onChange={() => setMode(k)} />{t}</label>)}{live.length < 2 && <small>This is the only cover left. To stop it, cancel the policy.</small>}</fieldset>
          {!removing && <label>{`New ${basis === "Insured for" ? "insured amount" : basis.toLowerCase()} (USD)`}<input name="value" required inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></label>}
          <label>Change starts<input name="from" type="date" required min={first} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Reason<input name="reason" required maxLength={200} placeholder={removing ? "Sold the van" : "Bought more stock"} /></label>
          <div><Go disabled={!ok}>{removing ? "Remove this cover" : "Change the amount"}</Go><p className="fine">The first bill stays on the statement. This is added under it.</p></div></form>
    </Flow>
  );
}

export function Cancel({ policy, covers, today, back, error }: { policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  const [on, setOn] = useState(today > policy.start ? today : policy.start);
  const ok = isDate(on) && on >= policy.start && on < policy.end;
  const lines = ok ? covers.map((c) => ({ c, x: priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: on, termStart: policy.rated, termEnd: policy.end, to: c.ended_on ?? undefined }) })).filter((l) => l.x.amount || !l.c.ended_on) : [];
  const after = policy.balance + lines.reduce((n, l) => n + l.x.amount, 0);
  return (
    <Flow photo="closing" home={back} links={<Link href={back}>Back</Link>} slip={<><div><p className="soft">{after > 0 ? "Still to pay" : "Back to the card"}</p><p className="huge">{money(Math.abs(after))}</p><p>No cancellation fee</p></div>
        <dl className="lines">{lines.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{plural(x.usedDays, "day")} used, costing {money(x.earned)}</small></dt><dd>{money(x.amount)}</dd></div>)}</dl></>}>
        <form action={cancel} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          <div><h1>When should cover end?</h1><p className="sub">Unused days come back to you. That day isn't covered.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Cover ends on<input name="on" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={on} onChange={(e) => setOn(e.target.value)} /></label>
          <label>Reason<input name="reason" required maxLength={200} placeholder="Closing the business" /></label>
          <p className="note plain">After {ok ? niceDate(on) : "that day"}, nothing that happens will be covered.</p>
          <Go className="btn line" disabled={!ok}>Cancel the policy</Go></form>
    </Flow>
  );
}
