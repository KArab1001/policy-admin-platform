"use client";
import { useState } from "react";
import Link from "next/link";
import { saveStep } from "@/app/actions";
import { Go } from "./ui";
import { Flow } from "./flow";
import { photoFor } from "./photo";
import { Range } from "./range";
import { PAYS } from "./ask";
import { PRODUCTS, addDays, basisOf, isDate, niceDate, termEnd, usd, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, LIMITS, STATES, allowed, levels, linesFor, suggested, type Answers, type CoverKey, type Line } from "@/lib/quote";

function Panel({ business, a, step, note, rates }: { rates: Rates; business: string; a: Answers; step: number; note?: string }) {
  const lines = linesFor(a, rates), total = lines.reduce((n, l) => n + l.annual, 0), priced = step >= 3, complete = priced && Boolean(a.claims) && (!a.covers?.includes("property") || Boolean(a.sprinklers));
  return (
    <>
      <div><h2>Quote summary</h2>{note && <p className="soft">{note}</p>}</div>
      <dl className="lines">
        <div><dt>Insured</dt><dd>{business || <i>Not entered</i>}</dd></div>
        <div><dt>Address</dt><dd>{a.street ? <>{a.street}<br />{a.city}, {a.state} {a.zip}</> : <i>{step === 1 ? "Not entered" : "Not entered"}</i>}</dd></div>
        {priced ? lines.map((l) => <div key={l.product}><dt>{l.name}</dt><dd>{complete && usd(l.annual)}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></dd></div>)
          : <div><dt>Coverage</dt><dd>{step >= 2 && lines.length ? lines.map((l) => <span key={l.product}>{PRODUCTS[l.product].label}</span>) : <i>{step === 2 ? "Not selected" : "Not selected"}</i>}</dd></div>}
        <div><dt>Policy term</dt><dd>{priced && isDate(a.start) ? <>{niceDate(a.start)}<br />to {niceDate(termEnd(a.start))}</> : <i>Not selected</i>}</dd></div>
      </dl>
      <div className="price" aria-live="polite"><span>Annual premium</span>{complete ? <b>{usd(total)}</b> : <em>Calculated at the end</em>}</div>
    </>
  );
}

export function Money({ label, value, set, min, max, step }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number }) {
  const [text, setText] = useState((value / 100).toLocaleString("en-US"));
  const type = (t: string) => { setText(t); const n = Math.round(Number(t.replace(/[$,\s]/g, "")) * 100); if (Number.isFinite(n)) set(n); };
  return (
    <div className="money"><label>{label}<span className="cash"><span aria-hidden="true">$</span><input inputMode="numeric" value={text} onChange={(e) => type(e.target.value)} /></span></label>
      <Range aria-label={`${label}, slider`} min={min * 100} max={max * 100} step={step * 100} value={Math.min(Math.max(value, min * 100), max * 100)} onChange={(e) => type((Number(e.target.value) / 100).toLocaleString("en-US"))} />
    </div>
  );
}

export function StepForm({ q, step, today, error, back, rates, blocked = [], client }: { client?: boolean; rates: Rates; blocked?: CoverKey[]; q: { id: string; business: string; trade: string; answers: Answers }; step: number; today: string; error?: string; back: string }) {
  const [a, setA] = useState<Answers>(() => ({ state: "CA", property: DEFAULTS.property, liability: DEFAULTS.liability, vehicle: DEFAULTS.vehicle, vehicleName: "", payroll: DEFAULTS.payroll, cyber: DEFAULTS.cyber, start: today, ...q.answers, covers: allowed(q.answers.covers ?? suggested(q.trade)).filter((c) => !blocked.includes(c)) }));
  const [key, setKey] = useState(0);
  const put = (x: Partial<Answers>) => setA((p) => ({ ...p, ...x }));
  const covers = a.covers!, has = (c: CoverKey) => covers.includes(c);
  const flip = (c: CoverKey) => put({ covers: allowed(has(c) ? covers.filter((x) => x !== c) : [...covers, c]) });
  const Pick = ({ k, label }: { k: "sprinklers" | "claims"; label: string }) => (
    <fieldset className="yn"><legend>{label}</legend><div>{(["yes", "no"] as const).map((o) => <label key={o} className={a[k] === o ? "on" : ""}><input type="radio" name={k} required checked={a[k] === o} onChange={() => put({ [k]: o })} />{o === "yes" ? "Yes" : "No"}</label>)}</div></fieldset>
  );
  const Limit = ({ k, label }: { k: "liability" | "cyber"; label: string }) => <label>{label}<select value={a[k]} onChange={(e) => put({ [k]: Number(e.target.value) })}>{LIMITS[k].map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label>;
  return (
    <Flow photo={photoFor(q.trade)} home={back} line={`Quote for ${q.business}`} links={<><span>Step {step} of 3</span><Link href={back}>Back</Link></>} slip={<Panel rates={rates} business={q.business} a={a} step={step} />}>
        <form action={saveStep} className="ask">
          <input type="hidden" name="quoteId" value={q.id} /><input type="hidden" name="step" value={step} /><input type="hidden" name="answers" value={JSON.stringify(a)} />
          {step === 1 && <>
            <div><h1>{"Business address"}</h1></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <label>Street address<input required maxLength={100} autoComplete="street-address" value={a.street ?? ""} onChange={(e) => put({ street: e.target.value })} /></label>
            <div className="three"><label>City<input required maxLength={60} autoComplete="address-level2" value={a.city ?? ""} onChange={(e) => put({ city: e.target.value })} /></label>
              <label>State<select value={a.state} onChange={(e) => put({ state: e.target.value })}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
              <label>ZIP code<input required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" value={a.zip ?? ""} onChange={(e) => put({ zip: e.target.value })} /></label></div>
            {a.state === "other" && <p className="note bad">Coverage isn't available in other states yet.</p>}
            <fieldset className="opts"><legend>{"Premises"}</legend>
              {([["rent", "Leased"], ["own", "Owned"]] as ["rent" | "own", string][]).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}
              <small>The building itself is not covered.</small></fieldset>
            <Go disabled={a.state === "other"}>Next</Go></>}
          {step === 2 && <>
            <div><h1>Coverage</h1><p className="sub">Typical coverage for a {q.trade.toLowerCase()} is preselected.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <div className="covers">{COVERS.map((c) => { const no = blocked.includes(c); return <label key={c} className={has(c) ? "on" : ""}><input type="checkbox" checked={has(c)} disabled={no} onChange={() => flip(c)} /><span><b>{PRODUCTS[c].label}</b>{no ? `Not available in ${STATES[a.state as keyof typeof STATES]}.` : PAYS[c]}</span></label>; })}</div>
            <Go disabled={!covers.length}>Next</Go></>}
          {step === 3 && <>
            <div><h1>Limits, values and term</h1><p className="sub">Estimates are accepted. These can be changed mid-term.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            {levels(a, rates).length > 0 && <fieldset className="levels"><legend>Compare limits</legend><div>{levels(a, rates).map((l) => <button type="button" key={l.name} aria-pressed={l.on} onClick={() => put(l.pick)}><b>{l.name}</b><small>{has("liability") && <>{usd(l.pick.liability)} liability</>}{has("liability") && has("cyber") && <br />}{has("cyber") && <>{usd(l.pick.cyber)} cyber</>}</small></button>)}</div></fieldset>}
            {has("property") && <div className="group"><Money key={key} label="Replacement cost of contents" value={a.property!} set={(n) => put({ property: n })} min={20000} max={500000} step={5000} />
              <div className="chips"><span>Typical</span>{([["Small office", 6_000_000], ["Retail or restaurant", 12_000_000], ["Large premises", 25_000_000]] as const).map(([t, n]) => <button type="button" key={t} onClick={() => { put({ property: n }); setKey(key + 1); }}>{t}</button>)}</div></div>}
            {has("liability") && <Limit k="liability" label="General liability, per-occurrence limit" />}
            {has("auto") && <div className="group"><label>Vehicle<input required maxLength={60} value={a.vehicleName ?? ""} placeholder="2023 Ford Transit" onChange={(e) => put({ vehicleName: e.target.value })} /></label><Money label="Current value" value={a.vehicle!} set={(n) => put({ vehicle: n })} min={5000} max={150000} step={1000} /></div>}
            {has("workers") && <Money label="Annual payroll" value={a.payroll!} set={(n) => put({ payroll: n })} min={20000} max={1000000} step={10000} />}
            {has("cyber") && <Limit k="cyber" label="Cyber, per-claim limit" />}
            <label>Effective date<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>12-month term, starting up to 60 days from today.</small></label>
            {has("property") && <Pick k="sprinklers" label="Automatic sprinkler system" />}<Pick k="claims" label="Claims in the last 3 years" />
            {a.claims === "yes" && <p className="note plain">Prior claims are referred to an underwriter before the policy can be issued.</p>}
            <Go>Quote</Go></>}
        </form>
    </Flow>
  );
}
