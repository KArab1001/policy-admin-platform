"use client";
import { useState } from "react";
import Link from "next/link";
import { saveStep, start } from "@/app/actions";
import { Go } from "./ui";
import { Flow } from "./flow";
import { photoFor } from "./photo";
import { Range } from "./range";
import { PolicyLine } from "./policy-line";
import { PRODUCTS, addDays, basisOf, isDate, niceDate, termEnd, usd, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, LIMITS, STATES, TRADES, allowed, levels, linesFor, suggested, type Answers, type CoverKey, type Line } from "@/lib/quote";

/** A quote as a full year: every cover from the first day to the last. */
export const YearOf = ({ lines, max }: { lines: Line[]; max?: number }) => <PolicyLine bands={lines.map((l) => ({ key: l.product, tone: l.product, label: l.name, annual: l.annual, from: 0, to: 365, until: 365 }))} span={365} max={max} className="small" label={`A full year of ${lines.map((l) => l.name.toLowerCase()).join(", ")}`} />;
function Panel({ business, a, step, note, rates }: { rates: Rates; business: string; a: Answers; step: number; note?: string }) {
  const lines = linesFor(a, rates), total = lines.reduce((n, l) => n + l.annual, 0), priced = step >= 3;
  return (
    <>
      <div><h2>Your policy</h2>{note && <p className="soft">{note}</p>}</div>
      <dl className="lines">
        <div><dt>Who's insured</dt><dd>{business || <i>You</i>}</dd></div>
        <div><dt>Where</dt><dd>{a.street ? <>{a.street}<br />{a.city}, {a.state} {a.zip}</> : <i>{step === 1 ? "This step" : "Next step"}</i>}</dd></div>
        {priced ? lines.map((l) => <div key={l.product}><dt>{l.name}</dt><dd>{usd(l.annual)}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></dd></div>)
          : <div><dt>What's covered</dt><dd>{step >= 2 && lines.length ? lines.map((l) => <span key={l.product}>{PRODUCTS[l.product].label}</span>) : <i>{step === 2 ? "Nothing chosen" : "Not chosen yet"}</i>}</dd></div>}
        <div><dt>When</dt><dd>{priced && isDate(a.start) ? <>{niceDate(a.start)}<br />to {niceDate(termEnd(a.start))}</> : <i>Not chosen yet</i>}</dd></div>
      </dl>
      {step >= 2 && lines.length > 0 && <YearOf lines={lines} />}
      <div className="price" aria-live="polite"><span>Price for the year</span>{priced ? <b>{usd(total)}<small>About ${(total / 36500).toFixed(2)} a day</small></b> : <em>{["After 3 steps", "After 2 steps", "Next step"][step]}</em>}</div>
    </>
  );
}

export function StartForm({ broker, error, trade = "", rates }: { rates: Rates; broker?: boolean; error?: string; trade?: string }) {
  const [business, setBusiness] = useState(""), [kind, setKind] = useState(trade);
  return (
    <Flow photo={broker && !kind ? "desk" : photoFor(kind)} line={broker ? "Quote for a client" : "Your instant quote"} home={broker ? "/broker" : "/"} links={broker ? <Link href="/broker">Back to clients</Link> : <><Link href="/signin?as=broker">For brokers</Link><Link href="/signin">Sign in</Link></>}
      slip={<Panel rates={rates} business={business} a={{}} step={0} note={broker ? "Your client sees this too." : "Fills in as you answer."} />}>
        <form action={start} className="ask">
          {broker && <input type="hidden" name="by" value="broker" />}
          <div><h1>{broker ? "Who is it for?" : "Get an instant quote"}</h1><p className="sub">{broker ? "The commission is yours." : "3 steps, and no card until you buy"}</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>What does {broker ? "their" : "your"} business do?<select name="trade" required value={kind} onChange={(e) => setKind(e.target.value)}><option value="" disabled>Choose one</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Business name<input name="business" required maxLength={80} autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} /></label>
          <label>{broker ? "Owner's name" : "Your name"}<input name="owner" required maxLength={80} autoComplete="name" /></label>
          <label>{broker ? "Owner's email" : "Work email"}<input name="email" type="email" required maxLength={120} autoComplete="email" /><small>{broker ? "They sign in with this." : "So you can stop and come back."}</small></label>
          <Go>{broker ? "Start their quote" : "Start my quote"}</Go>
          {!broker && <p className="sub">Already have an account? <Link href="/signin">Sign in</Link></p>}
          {!broker && <p className="fine">Unofficial Corgi work trial demo. Not real insurance. Use a made-up email, like you@example.com.</p>}
        </form>
    </Flow>
  );
}

const COVER_TEXT: Record<CoverKey, string> = {
  property: "Fire, theft, burst pipes.",
  liability: "Someone's hurt, or their property is damaged.",
  auto: "Your main vehicle. Add more later.",
  workers: "Your team gets hurt at work.",
  cyber: "Hacks and data leaks.",
};

export function Money({ label, value, set, min, max, step }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number }) {
  const [text, setText] = useState((value / 100).toLocaleString("en-US"));
  const type = (t: string) => { setText(t); const n = Math.round(Number(t.replace(/[$,\s]/g, "")) * 100); if (Number.isFinite(n)) set(n); };
  return (
    <div className="money"><label>{label}<span className="cash"><span aria-hidden="true">$</span><input inputMode="numeric" value={text} onChange={(e) => type(e.target.value)} /></span></label>
      <Range aria-label={`${label}, slider`} min={min * 100} max={max * 100} step={step * 100} value={Math.min(Math.max(value, min * 100), max * 100)} onChange={(e) => type((Number(e.target.value) / 100).toLocaleString("en-US"))} />
    </div>
  );
}

export function StepForm({ q, step, today, error, back, rates, blocked = [] }: { rates: Rates; blocked?: CoverKey[]; q: { id: string; business: string; trade: string; answers: Answers }; step: number; today: string; error?: string; back: string }) {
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
    <Flow photo={photoFor(q.trade)} home={back} line="Your instant quote" links={<><span>Step {step} of 3</span><Link href={back}>Back</Link></>} slip={<Panel rates={rates} business={q.business} a={a} step={step} />}>
        <form action={saveStep} className="ask">
          <input type="hidden" name="quoteId" value={q.id} /><input type="hidden" name="step" value={step} /><input type="hidden" name="answers" value={JSON.stringify(a)} />
          {step === 1 && <>
            <div><h1>Where is your business?</h1></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <label>Street address<input required maxLength={100} autoComplete="street-address" value={a.street ?? ""} onChange={(e) => put({ street: e.target.value })} /></label>
            <div className="three"><label>City<input required maxLength={60} autoComplete="address-level2" value={a.city ?? ""} onChange={(e) => put({ city: e.target.value })} /></label>
              <label>State<select value={a.state} onChange={(e) => put({ state: e.target.value })}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
              <label>ZIP code<input required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" value={a.zip ?? ""} onChange={(e) => put({ zip: e.target.value })} /></label></div>
            {a.state === "other" && <p className="note bad">We don't sell in other states yet.</p>}
            <fieldset className="opts"><legend>Do you rent or own the space?</legend>
              {([["rent", "I rent it"], ["own", "I own the building"]] as const).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}
              <small>{a.tenure === "own" ? "Covers what's inside. Not the building." : "Covers what's inside. Your landlord covers the building."}</small></fieldset>
            <Go disabled={a.state === "other"}>Choose my cover</Go></>}
          {step === 2 && <>
            <div><h1>What do you need covered?</h1><p className="sub">We've ticked what a {q.trade.toLowerCase()} usually needs.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <div className="covers">{COVERS.map((c) => { const no = blocked.includes(c); return <label key={c} className={has(c) ? "on" : ""}><input type="checkbox" checked={has(c)} disabled={no} onChange={() => flip(c)} /><span><b>{PRODUCTS[c].label}</b>{no ? `Not sold in ${STATES[a.state as keyof typeof STATES]} yet.` : COVER_TEXT[c]}</span></label>; })}</div>
            <Go disabled={!covers.length}>Add the details</Go></>}
          {step === 3 && <>
            <div><h1>How much cover do you need?</h1><p className="sub">A rough guess is fine.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            {levels(a, rates).length > 0 && <fieldset className="levels"><legend>Compare limits</legend><div>{levels(a, rates).map((l) => <button type="button" key={l.name} aria-pressed={l.on} onClick={() => put(l.pick)}><b>{l.name}</b><span>{usd(l.total)} a year</span><small>{has("liability") && <>{usd(l.pick.liability)} liability</>}{has("liability") && has("cyber") && <br />}{has("cyber") && <>{usd(l.pick.cyber)} cyber</>}</small></button>)}</div></fieldset>}
            {has("property") && <div className="group"><Money key={key} label="Cost to replace everything inside" value={a.property!} set={(n) => put({ property: n })} min={20000} max={500000} step={5000} />
              <div className="chips"><span>Not sure?</span>{([["Small office", 6_000_000], ["Shop or kitchen", 12_000_000], ["Bigger", 25_000_000]] as const).map(([t, n]) => <button type="button" key={t} onClick={() => { put({ property: n }); setKey(key + 1); }}>{t}</button>)}</div></div>}
            {has("liability") && <Limit k="liability" label="Liability limit, per claim" />}
            {has("auto") && <div className="group"><label>Which vehicle?<input required maxLength={60} value={a.vehicleName ?? ""} placeholder="Delivery van" onChange={(e) => put({ vehicleName: e.target.value })} /></label><Money label="What it's worth" value={a.vehicle!} set={(n) => put({ vehicle: n })} min={5000} max={150000} step={1000} /></div>}
            {has("workers") && <Money label="Yearly payroll" value={a.payroll!} set={(n) => put({ payroll: n })} min={20000} max={1000000} step={10000} />}
            {has("cyber") && <Limit k="cyber" label="Cyber limit, per claim" />}
            <label>When should cover start?<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>You can fix this later.</small></label>
            {has("property") && <Pick k="sprinklers" label="Sprinklers in the building?" />}<Pick k="claims" label="Any claims in the last 3 years?" />
            {a.claims === "yes" && <p className="note plain">That's fine. An underwriter checks it before you buy.</p>}
            <Go>See my quote</Go></>}
        </form>
    </Flow>
  );
}
