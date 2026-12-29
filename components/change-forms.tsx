"use client";
import { useState } from "react";
import { addCover, cancel, changeCover, changeStart } from "@/app/actions";
import { Go } from "./ui";
import { Flow } from "./flow";
import { Term } from "./term";
import { PRODUCTS, basisOf, isProduct, addDays, daysBetween, isDate, money, niceDate, plural, priceCancel, priceCharge, priceCorrection, usd, type ProductKey, type Rates } from "@/lib/pricing";
import { limitsFor } from "@/lib/quote";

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
  return (
    <Flow back={{ href: back, label: "Policy" }} title="Correct effective date" sub={`Currently ${niceDate(old)}.`} slip={<>
        <div><p className="soft">{total < 0 ? "Return premium" : "Additional premium"}</p><p className="huge">{days === 0 ? "–" : money(Math.abs(total))}</p><p>{days === 0 ? "Select a new date" : `for ${plural(Math.abs(days), "day")} ${days > 0 ? "more" : "less"} coverage`}</p></div>
        <dl className="lines"><div><dt>Paid so far</dt><dd>{money(paid)}</dd></div>{changes.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{usd(c.annual)} × {x.newDays} ÷ {x.termDays} days, less {money(x.oldAmount)} billed</small></dt><dd>{x.amount > 0 ? "+" : ""}{money(x.amount)}</dd></div>)}</dl>
      </>}>
        <form action={changeStart} className="ask">
          <input type="hidden" name="policyId" value={policy.id} />
          {error && <p className="note bad" role="alert">{error}</p>}
          {alone.length > 0 ? <fieldset className="opts"><legend>Applies to</legend>{[...alone.map((c) => [c.id, c.name, c.effective_date]), ["policy", "Entire policy", policy.start]].map(([k, t, d]) => <label key={k} className={target === k ? "on" : ""}><input type="radio" name="target" value={k} checked={target === k} onChange={() => pick(k)} /><span>{t}<small>Effective {niceDate(d)}</small></span></label>)}</fieldset> : <input type="hidden" name="target" value="policy" />}
          <label>New effective date<input name="from" type="date" required min={min} max={addDays(stop, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Supporting document<input name="reason" required maxLength={200} placeholder="Vehicle bill of sale" /></label>
          {past && <label className="tick"><input type="checkbox" name="noLosses" required /><span><b>No known losses</b>I confirm there were no losses or claims between the new date and today.</span></label>}
          <div><Go disabled={!valid || days === 0}>Confirm</Go><p className="fine">The original charge stays on the statement. This posts as a separate line.</p></div>
        </form>
    </Flow>
  );
}

const toCents = (s: string) => Math.round(Number(s.replace(/[$,\s]/g, "")) * 100) || 0;
/** Set limits are a dropdown, values are typed. */
function Amount({ product, label, value, set }: { product: string; label: string; value: string; set: (v: string) => void }) {
  const limits = limitsFor(product), show = (n: number) => (n / 100).toLocaleString("en-US");
  return <label>{label}{limits ? <select name="value" required value={value} onChange={(e) => set(e.target.value)}><option value="" disabled>Select</option>{limits.map((n) => <option key={n} value={show(n)}>{usd(n)}</option>)}</select>
    : <input name="value" required inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} />}</label>;
}
export function AddCover({ policy, covers, today, back, error, kind, rates }: { rates: Rates; kind?: string; policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  // A policy can list many vehicles, but only one of everything else.
  const kinds = (Object.keys(PRODUCTS) as ProductKey[]).filter((k) => k === "auto" || !covers.some((c) => c.product === k && !c.ended_on));
  const wanted = kinds.find((k) => k === kind) ?? "auto";
  const [product, setProduct] = useState<ProductKey>(wanted), [value, setValue] = useState("");
  const first = today > policy.start ? today : policy.start;
  const [from, setFrom] = useState(first);
  const v = toCents(value), ok = v >= 100_000 && v <= 500_000_000 && isDate(from) && from >= policy.start && from < policy.end;
  const c = ok ? priceCharge({ insuredValue: v, rateBps: rates[product], from, termStart: policy.rated, termEnd: policy.end }) : null;
  return (
    <Flow back={{ href: back, label: "Policy" }} title="Add coverage" sub="Premium is prorated to the end of the policy term." slip={<><div><p className="soft">Additional premium</p><p className="huge">{c ? money(c.amount) : "–"}</p><p>{c ? `for ${plural(c.days, "day")}, prorated` : "Enter the coverage details"}</p></div>
        {c && <dl className="lines"><div><dt>Annual premium</dt><dd>{usd(c.annual)}</dd></div><div><dt>Days in force</dt><dd>{c.days} of {c.termDays}</dd></div><div><dt>Expires</dt><dd>{niceDate(policy.end)}</dd></div></dl>}</>}>
        <form action={addCover} className="ask"><input type="hidden" name="rate" value={rates[product]} /><input type="hidden" name="policyId" value={policy.id} />
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Coverage<select name="product" value={product} onChange={(e) => { const k = e.target.value as ProductKey; setProduct(k); setValue(""); }}>{kinds.map((k) => <option key={k} value={k}>{PRODUCTS[k].label}</option>)}</select></label>
          {product === "auto" && <label>Vehicle<input name="name" required maxLength={60} placeholder="2023 Ford Transit" /></label>}
          <Amount key={product} product={product} label={`${product === "property" ? "Replacement cost of contents" : PRODUCTS[product].basis} (USD)`} value={value} set={setValue} />
          <label>Effective date<input name="from" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <Go disabled={!c}>Add</Go></form>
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
    <Flow back={{ href: back, label: "Policy" }} title="Change limits" sub="Premium is recalculated from the effective date of the change." slip={<><div><p className="soft">{net < 0 ? "Return premium" : "Additional premium"}</p><p className="huge">{old ? money(Math.abs(net)) : "–"}</p><p>{old ? `for ${plural(daysBetween(from, policy.end), "day")}, prorated` : removing ? "Select an effective date" : "Enter a new amount"}</p></div>
        {old && <dl className="lines"><div><dt>{removing ? c.name : "Current"}<small>{plural(old.usedDays, "day")} earned, the rest is credited</small></dt><dd>{money(old.amount)}</dd></div>{next && <div><dt>New<small>{usd(next.annual)} × {next.days} ÷ {next.termDays} days</small></dt><dd>+{money(next.amount)}</dd></div>}</dl>}</>}>
        <form action={changeCover} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          {error && <p className="note bad" role="alert">{error}</p>}
          <fieldset className="opts"><legend>Coverage</legend>{live.map((x) => <label key={x.id} className={x.id === target ? "on" : ""}><input type="radio" name="coverageId" value={x.id} checked={x.id === target} onChange={() => pick(x)} /><span>{x.name}<small>{basisOf(x.product)} {usd(x.insured_value)}</small></span></label>)}</fieldset>
          <fieldset className="opts"><legend>Change</legend>{([["amount", "New limit or value"], ["remove", "Remove coverage"]] as const).map(([k, t]) => <label key={k} className={mode === k ? "on" : ""}><input type="radio" name="mode" value={k} checked={mode === k} disabled={k === "remove" && live.length < 2} onChange={() => setMode(k)} />{t}</label>)}{live.length < 2 && <small>The last coverage can't be removed. Cancel the policy instead.</small>}</fieldset>
          {!removing && <Amount product={c.product} label={`New ${basis.toLowerCase()} (USD)`} value={value} set={setValue} />}
          <label>Effective date<input name="from" type="date" required min={first} max={addDays(policy.end, -1)} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Reason<input name="reason" required maxLength={200} placeholder={removing ? "Vehicle sold" : "Inventory increased"} /></label>
          <div><Go disabled={!ok}>Confirm</Go><p className="fine">The original charge stays on the statement. This posts as a separate line.</p></div></form>
    </Flow>
  );
}

export function Cancel({ policy, covers, today, back, error, renewal, pick }: { renewal?: string; /** A day chosen before getting here. */ pick?: string; policy: Pol; covers: Cov[]; today: string; back: string; error?: string }) {
  const [on, setOn] = useState(isDate(pick) && pick >= policy.start && pick < policy.end ? pick : today > policy.start ? today : policy.start);
  const ok = isDate(on) && on >= policy.start && on < policy.end;
  const lines = ok ? covers.map((c) => ({ c, x: priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: on, termStart: policy.rated, termEnd: policy.end, to: c.ended_on ?? undefined }) })).filter((l) => l.x.amount || !l.c.ended_on) : [];
  const after = policy.balance + lines.reduce((n, l) => n + l.x.amount, 0);
  return (
    <Flow back={{ href: back, label: "Policy" }} title="Cancel policy" sub="Unearned premium is refunded pro rata." stage={today >= policy.start && today < policy.end && <Term policy={policy} covers={covers} today={today} day={ok ? on : today} onDay={setOn} />} slip={<><div><p className="soft">{after > 0 ? "Balance due" : "Refund"}</p><p className="huge">{money(Math.abs(after))}</p><p>No cancellation fee</p></div>
        <dl className="lines">{lines.map(({ c, x }) => <div key={c.id}><dt>{c.name}<small>{plural(x.usedDays, "day")} earned, {money(x.earned)}</small></dt><dd>{money(x.amount)}</dd></div>)}</dl></>}>
        <form action={cancel} className="ask"><input type="hidden" name="policyId" value={policy.id} />
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>Cancellation date<input name="on" type="date" required min={policy.start} max={addDays(policy.end, -1)} value={on} onChange={(e) => setOn(e.target.value)} /></label>
          <label>Reason<input name="reason" required maxLength={200} placeholder="Business closed" /></label>
          <div><h2 className="small">After cancellation</h2><dl className="after"><div><dt>Coverage</dt><dd>Ends {ok ? niceDate(on) : "on the cancellation date"}. Later losses aren't covered.</dd></div><div><dt>Refund</dt><dd>{after < 0 ? "Returned to the original payment method after review." : "No refund is due."}</dd></div>{renewal && <div><dt>Renewal</dt><dd>{renewal} is canceled too and credited in full.</dd></div>}<div><dt>Certificates</dt><dd>Certificates already issued show the policy as canceled.</dd></div><div><dt>Reinstatement</dt><dd>Not available. Coverage requires a new policy.</dd></div></dl></div>
          <Go disabled={!ok}>Confirm</Go></form>
    </Flow>
  );
}
