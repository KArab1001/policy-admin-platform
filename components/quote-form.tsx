"use client";
import { useState } from "react";
import Link from "next/link";
import { saveStep, start } from "@/app/actions";
import { Go } from "./ui";
import { Flow } from "./flow";
import { PRODUCTS, addDays, basisOf, isDate, niceDate, termEnd, usd } from "@/lib/pricing";
import { COVERS, DEFAULTS, LIMITS, STATES, TRADES, allowed, levels, linesFor, suggested, type Answers, type CoverKey } from "@/lib/quote";

function Panel({ business, a, step, note }: { business: string; a: Answers; step: number; note?: string }) {
  const lines = linesFor(a), total = lines.reduce((n, l) => n + l.annual, 0), priced = step >= 3;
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
      <div className="price" aria-live="polite"><span>Price for the year</span>{priced ? <b>{usd(total)}<small>About ${(total / 36500).toFixed(2)} a day</small></b> : <em>{["After 3 steps", "After 2 steps", "Next step"][step]}</em>}</div>
    </>
  );
}

export function StartForm({ broker, error }: { broker?: boolean; error?: string }) {
  const [business, setBusiness] = useState("");
  return (
    <Flow sky={broker ? "Quote for a client" : "Get your quote"} home={broker ? "/broker" : "/"} links={broker ? <Link href="/broker">Back to clients</Link> : <><Link href="/signin?as=broker">For brokers</Link><Link href="/signin">Sign in</Link></>}
      slip={<Panel business={business} a={{}} step={0} note={broker ? "Your client sees the same thing you do." : "It fills in here as you answer, so you always know what you're buying."} />}>
        <form action={start} className="ask">
          {broker && <input type="hidden" name="by" value="broker" />}
          <div><h1>{broker ? "Who is it for?" : "Let's insure your business"}</h1><p className="sub">{broker ? "We'll link them to you, so the commission is yours." : "3 short steps, about 3 minutes. No call, and no card until you decide to buy."}</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>What does {broker ? "their" : "your"} business mainly do?<select name="trade" required defaultValue=""><option value="" disabled>Choose one</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Business name<input name="business" required maxLength={80} autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} /></label>
          <label>{broker ? "Owner's name" : "Your name"}<input name="owner" required maxLength={80} autoComplete="name" /></label>
          <label>{broker ? "Owner's email" : "Work email"}<input name="email" type="email" required maxLength={120} autoComplete="email" /><small>{broker ? "They'll use this to sign in and pay." : "We save your answers to this email, so you can stop and come back."}</small></label>
          <Go>{broker ? "Start their quote" : "Start my quote"}</Go>
          {!broker && <p className="sub">Already have an account? <Link href="/signin">Sign in</Link></p>}
          {!broker && <p className="fine">Built for the Corgi work trial. An unofficial demo, not a Corgi product or real insurance. Use a made-up email like you@example.com.</p>}
        </form>
    </Flow>
  );
}

const COVER_TEXT: Record<CoverKey, string> = {
  property: "Your fit-out, equipment and stock, if there's a fire, theft or burst pipe.",
  liability: "If someone is hurt or their property is damaged, and they make a claim against you.",
  auto: "Your main van, truck or car, listed by name. You can add more later.",
  workers: "Medical bills and lost wages if someone who works for you is hurt on the job.",
  cyber: "Getting back up after a hack or a data leak.",
};

function Money({ label, value, set, min, max, step }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number }) {
  const [text, setText] = useState((value / 100).toLocaleString("en-US"));
  const type = (t: string) => { setText(t); const n = Math.round(Number(t.replace(/[$,\s]/g, "")) * 100); if (Number.isFinite(n)) set(n); };
  return (
    <div className="money"><label>{label}<span className="cash"><span aria-hidden="true">$</span><input inputMode="numeric" value={text} onChange={(e) => type(e.target.value)} /></span></label>
      <input type="range" aria-label={`${label}, slider`} min={min * 100} max={max * 100} step={step * 100} value={Math.min(Math.max(value, min * 100), max * 100)} onChange={(e) => type((Number(e.target.value) / 100).toLocaleString("en-US"))} />
    </div>
  );
}

export function StepForm({ q, step, today, error, back }: { q: { id: string; business: string; trade: string; answers: Answers }; step: number; today: string; error?: string; back: string }) {
  const [a, setA] = useState<Answers>(() => ({ state: "CA", property: DEFAULTS.property, liability: DEFAULTS.liability, vehicle: DEFAULTS.vehicle, vehicleName: "", payroll: DEFAULTS.payroll, cyber: DEFAULTS.cyber, start: today, ...q.answers, covers: allowed(q.answers.covers ?? suggested(q.trade)) }));
  const [key, setKey] = useState(0);
  const put = (x: Partial<Answers>) => setA((p) => ({ ...p, ...x }));
  const covers = a.covers!, has = (c: CoverKey) => covers.includes(c);
  const flip = (c: CoverKey) => put({ covers: allowed(has(c) ? covers.filter((x) => x !== c) : [...covers, c]) });
  const Pick = ({ k, label }: { k: "sprinklers" | "claims"; label: string }) => (
    <fieldset className="yn"><legend>{label}</legend><div>{(["yes", "no"] as const).map((o) => <label key={o} className={a[k] === o ? "on" : ""}><input type="radio" name={k} required checked={a[k] === o} onChange={() => put({ [k]: o })} />{o === "yes" ? "Yes" : "No"}</label>)}</div></fieldset>
  );
  const Limit = ({ k, label }: { k: "liability" | "cyber"; label: string }) => <label>{label}<select value={a[k]} onChange={(e) => put({ [k]: Number(e.target.value) })}>{LIMITS[k].map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label>;
  return (
    <Flow home={back} sky="Get your quote" links={<><span>Step {step} of 3</span><Link href={back}>Back</Link></>} slip={<Panel business={q.business} a={a} step={step} />}>
        <form action={saveStep} className="ask">
          <input type="hidden" name="quoteId" value={q.id} /><input type="hidden" name="step" value={step} /><input type="hidden" name="answers" value={JSON.stringify(a)} />
          {step === 1 && <>
            <div><h1>Where is your business?</h1><p className="sub">The state decides which cover we can offer you.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <label>Street address<input required maxLength={100} autoComplete="street-address" value={a.street ?? ""} onChange={(e) => put({ street: e.target.value })} /></label>
            <div className="three"><label>City<input required maxLength={60} autoComplete="address-level2" value={a.city ?? ""} onChange={(e) => put({ city: e.target.value })} /></label>
              <label>State<select value={a.state} onChange={(e) => put({ state: e.target.value })}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
              <label>ZIP code<input required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" value={a.zip ?? ""} onChange={(e) => put({ zip: e.target.value })} /></label></div>
            {a.state === "other" && <p className="note bad">We only cover businesses in California, New York and Texas for now.</p>}
            <fieldset className="opts"><legend>Do you rent or own the space?</legend>
              {([["rent", "I rent it"], ["own", "I own the building"]] as const).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}
              <small>{a.tenure === "own" ? "This covers what's inside. The building itself needs separate cover, which we don't sell yet." : "If you rent, your landlord insures the building. This covers what's inside."}</small></fieldset>
            <Go disabled={a.state === "other"}>Choose my cover</Go></>}
          {step === 2 && <>
            <div><h1>What could you not afford to lose?</h1><p className="sub">We've ticked what a {q.trade.toLowerCase()} usually needs.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <div className="covers">{COVERS.map((c) => <label key={c} className={has(c) ? "on" : ""}><input type="checkbox" checked={has(c)} onChange={() => flip(c)} /><span><b>{PRODUCTS[c].label}</b>{COVER_TEXT[c]}</span></label>)}</div>
            <Go disabled={!covers.length}>Add the details</Go></>}
          {step === 3 && <>
            <div><h1>How much cover do you need?</h1><p className="sub">A rough guess is fine. Watch the price move as you change it.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            {levels(a).length > 0 && <fieldset className="levels"><legend>Compare limits</legend><div>{levels(a).map((l) => <button type="button" key={l.name} aria-pressed={l.on} onClick={() => put(l.pick)}><b>{l.name}</b><span>{usd(l.total)} a year</span><small>{has("liability") && <>{usd(l.pick.liability)} liability</>}{has("liability") && has("cyber") && <br />}{has("cyber") && <>{usd(l.pick.cyber)} cyber</>}</small></button>)}</div></fieldset>}
            {has("property") && <div className="group"><Money key={key} label="Cost to replace your fit-out, equipment and stock" value={a.property!} set={(n) => put({ property: n })} min={20000} max={500000} step={5000} />
              <div className="chips"><span>Not sure?</span>{([["Small office", 6_000_000], ["Shop or kitchen", 12_000_000], ["Bigger", 25_000_000]] as const).map(([t, n]) => <button type="button" key={t} onClick={() => { put({ property: n }); setKey(key + 1); }}>{t}</button>)}</div></div>}
            {has("liability") && <Limit k="liability" label="Most we'd pay for one liability claim" />}
            {has("auto") && <div className="group"><label>Which vehicle?<input required maxLength={60} value={a.vehicleName ?? ""} placeholder="Delivery van" onChange={(e) => put({ vehicleName: e.target.value })} /></label><Money label="What it's worth" value={a.vehicle!} set={(n) => put({ vehicle: n })} min={5000} max={150000} step={1000} /></div>}
            {has("workers") && <Money label="What you pay your staff in a year" value={a.payroll!} set={(n) => put({ payroll: n })} min={20000} max={1000000} step={10000} />}
            {has("cyber") && <Limit k="cyber" label="Most we'd pay for one cyber claim" />}
            <label>When should cover start?<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>If you get this wrong, you can correct it later and see the cost first.</small></label>
            {has("property") && <Pick k="sprinklers" label="Does the building have sprinklers?" />}<Pick k="claims" label="Any insurance claims in the last 3 years?" />
            {a.claims === "yes" && <p className="note plain">That's fine. An underwriter will check the quote before you can buy.</p>}
            <Go>See my quote</Go></>}
        </form>
    </Flow>
  );
}
