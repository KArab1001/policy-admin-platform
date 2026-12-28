"use client";
import { useState } from "react";
import Link from "next/link";
import { saveStep, start } from "@/app/actions";
import { Go } from "./ui";
import { addDays, isDate, niceDate, termEnd, usd } from "@/lib/pricing";
import { DEFAULTS, STATES, TRADES, allowed, linesFor, suggested, type Answers, type CoverKey } from "@/lib/quote";

function Panel({ business, a, step, note }: { business: string; a: Answers; step: number; note?: string }) {
  const lines = linesFor(a), total = lines.reduce((n, l) => n + l.annual, 0), priced = step >= 3;
  return (
    <section className="panel" aria-label="Your policy so far">
      <Link href="/" className="brand">Poise</Link>
      <div><h2>Your policy</h2>{note && <p className="soft">{note}</p>}</div>
      <dl className="lines">
        <div><dt>Who's insured</dt><dd>{business || <i>You</i>}</dd></div>
        <div><dt>Where</dt><dd>{a.street ? <>{a.street}<br />{a.city}, {a.state} {a.zip}</> : <i>{step === 1 ? "This step" : "Next step"}</i>}</dd></div>
        {priced ? lines.map((l) => <div key={l.product}><dt>{l.name}</dt><dd>{usd(l.annual)}<small>Insured for {usd(l.insuredValue)}</small></dd></div>)
          : <div><dt>What's covered</dt><dd>{step >= 2 && lines.length ? lines.map((l) => <span key={l.product}>{l.product === "device" ? "Treatment equipment" : l.name}</span>) : <i>{step === 2 ? "Nothing chosen" : "Not chosen yet"}</i>}</dd></div>}
        <div><dt>When</dt><dd>{priced && isDate(a.start) ? <>{niceDate(a.start)}<br />to {niceDate(termEnd(a.start))}</> : <i>Not chosen yet</i>}</dd></div>
      </dl>
      <div className="price" aria-live="polite"><span>Price for the year</span>{priced ? <b>{usd(total)}<small>About ${(total / 36500).toFixed(2)} a day</small></b> : <em>{["After 3 steps", "After 2 steps", "Next step"][step]}</em>}</div>
    </section>
  );
}

export function StartForm({ broker, error }: { broker?: boolean; error?: string }) {
  const [business, setBusiness] = useState("");
  return (
    <div className="split">
      <Panel business={business} a={{}} step={0} note={broker ? "Your client sees the same thing you do." : "It fills in here as you answer, so you always know what you're buying."} />
      <main className="pane">
        <nav>{broker ? <Link href="/broker">Back to clients</Link> : <><Link href="/signin?as=broker">Brokers</Link><Link href="/signin">Sign in</Link></>}</nav>
        <form action={start} className="ask">
          {broker && <input type="hidden" name="by" value="broker" />}
          <div><h1>{broker ? "Quote for a client" : "Insure your studio"}</h1><p className="sub">{broker ? "We'll link them to you, so the commission is yours." : "3 short steps, then your price. No call, and no card until you decide to buy."}</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          <label>What does {broker ? "their" : "your"} business mainly do?<select name="trade" required defaultValue=""><option value="" disabled>Choose one</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Studio name<input name="business" required maxLength={80} autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} /></label>
          <label>{broker ? "Owner's name" : "Your name"}<input name="owner" required maxLength={80} autoComplete="name" /></label>
          <label>{broker ? "Owner's email" : "Work email"}<input name="email" type="email" required maxLength={120} autoComplete="email" /><small>{broker ? "They'll use this to sign in and pay." : "We save your answers to this email, so you can stop and come back."}</small></label>
          <Go>{broker ? "Start their quote" : "Start my quote"}</Go>
          {!broker && <p className="fine">Built for the Corgi work trial. An independent concept, not a Corgi product or real insurance. Use a made-up email like you@example.com.</p>}
        </form>
      </main>
    </div>
  );
}

const COVER_TEXT: Record<CoverKey, [string, string]> = {
  studio: ["Commercial property", "Your fit-out, furniture and stock, if there's a fire, theft or burst pipe."],
  device: ["Treatment equipment", "Your laser or main machine, listed by name. You can add more later."],
  income: ["Lost income", "Pays you while the studio is closed for repairs."],
  liability: ["General liability", "If a client is hurt in your studio and makes a claim against you."],
  umbrella: ["Umbrella", "Extra on top of general liability, for very large claims."],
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
  const [a, setA] = useState<Answers>(() => ({ state: "CA", property: DEFAULTS.property, equipment: DEFAULTS.equipment, equipmentName: q.trade === "Skin and laser studio" ? "Laser machine" : "", income: DEFAULTS.income, start: today, ...q.answers, covers: q.answers.covers ?? suggested(q.trade) }));
  const [key, setKey] = useState(0);
  const put = (x: Partial<Answers>) => setA((p) => ({ ...p, ...x }));
  const covers = a.covers!, has = (c: CoverKey) => covers.includes(c);
  const flip = (c: CoverKey) => put({ covers: allowed(has(c) ? covers.filter((x) => x !== c) : [...covers, c]) });
  const Pick = ({ k, label }: { k: "sprinklers" | "claims"; label: string }) => (
    <fieldset className="yn"><legend>{label}</legend><div>{(["yes", "no"] as const).map((o) => <label key={o} className={a[k] === o ? "on" : ""}><input type="radio" name={k} required checked={a[k] === o} onChange={() => put({ [k]: o })} />{o === "yes" ? "Yes" : "No"}</label>)}</div></fieldset>
  );
  return (
    <div className="split">
      <Panel business={q.business} a={a} step={step} />
      <main className="pane">
        <nav className="wide"><Link href={back}>Back</Link><span>Step {step} of 3</span></nav>
        <form action={saveStep} className="ask">
          <input type="hidden" name="quoteId" value={q.id} /><input type="hidden" name="step" value={step} /><input type="hidden" name="answers" value={JSON.stringify(a)} />
          {step === 1 && <>
            <div><h1>Where is your studio?</h1><p className="sub">The state decides which cover we can offer you.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <label>Street address<input required maxLength={100} autoComplete="street-address" value={a.street ?? ""} onChange={(e) => put({ street: e.target.value })} /></label>
            <div className="three"><label>City<input required maxLength={60} autoComplete="address-level2" value={a.city ?? ""} onChange={(e) => put({ city: e.target.value })} /></label>
              <label>State<select value={a.state} onChange={(e) => put({ state: e.target.value })}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
              <label>ZIP code<input required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" value={a.zip ?? ""} onChange={(e) => put({ zip: e.target.value })} /></label></div>
            {a.state === "other" && <p className="note bad">We only cover studios in California, New York and Texas for now.</p>}
            <fieldset className="opts"><legend>Do you rent or own the space?</legend>
              {([["rent", "I rent it"], ["own", "I own the building"]] as const).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}
              <small>{a.tenure === "own" ? "This covers what's inside. The building itself needs separate cover, which we don't sell yet." : "If you rent, your landlord insures the building. This covers what's inside."}</small></fieldset>
            <Go disabled={a.state === "other"}>Choose my cover</Go></>}
          {step === 2 && <>
            <div><h1>What could you not afford to lose?</h1><p className="sub">We've ticked what a {q.trade.toLowerCase()} usually needs.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            <div className="covers">{(Object.keys(COVER_TEXT) as CoverKey[]).map((c) => { const off = c === "umbrella" && !has("liability"); return (
              <label key={c} className={`${has(c) ? "on" : ""} ${c === "umbrella" ? "under" : ""}`}><input type="checkbox" checked={has(c)} disabled={off} onChange={() => flip(c)} /><span><b>{COVER_TEXT[c][0]}</b>{off ? "Sits on top of general liability. Choose that first to add it." : COVER_TEXT[c][1]}</span></label>); })}</div>
            <Go disabled={!covers.length}>Add the details</Go></>}
          {step === 3 && <>
            <div><h1>What would it cost to replace?</h1><p className="sub">A rough guess is fine. Watch the price move as you change it.</p></div>
            {error && <p className="note bad" role="alert">{error}</p>}
            {has("studio") && <div className="group"><Money key={key} label="Fit-out, furniture and stock" value={a.property!} set={(n) => put({ property: n })} min={20000} max={300000} step={5000} />
              <div className="chips"><span>Not sure?</span>{([["1 or 2 rooms", 6_000_000], ["3 to 5 rooms", 12_000_000], ["Bigger", 25_000_000]] as const).map(([t, n]) => <button type="button" key={t} onClick={() => { put({ property: n }); setKey(key + 1); }}>{t}</button>)}</div></div>}
            {has("device") && <div className="group"><label>Which machine?<input required maxLength={60} value={a.equipmentName ?? ""} placeholder="Laser machine" onChange={(e) => put({ equipmentName: e.target.value })} /></label><Money label="Cost of a new one" value={a.equipment!} set={(n) => put({ equipment: n })} min={5000} max={120000} step={1000} /></div>}
            {has("income") && <Money label="What the studio earns in a year" value={a.income!} set={(n) => put({ income: n })} min={20000} max={500000} step={5000} />}
            <label>When should cover start?<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>If you get this wrong, you can correct it later and see the cost first.</small></label>
            <Pick k="sprinklers" label="Does the building have sprinklers?" /><Pick k="claims" label="Any property claims in the last 3 years?" />
            {a.claims === "yes" && <p className="note plain">That's fine. An underwriter will check the quote before you can buy.</p>}
            <Go>See my quote</Go></>}
        </form>
      </main>
    </div>
  );
}
