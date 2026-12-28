"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, usd } from "@/lib/pricing";
import { COVERS, DEFAULTS, TRADES, TRADE_PLURALS, linesFor, suggested, tradeFrom, type CoverKey } from "@/lib/quote";
import { Count } from "./count";
import { Film } from "./film";
import { Icon } from "./icons";
import { Photo, photoFor } from "./photo";

/** The one amount worth playing with for each cover, as [label, field, lowest, highest, step] in dollars. */
const KNOBS = { workers: ["Yearly payroll", "payroll", 50_000, 500_000, 10_000], property: ["What's inside is worth", "property", 20_000, 400_000, 5_000], auto: ["The vehicle is worth", "vehicle", 10_000, 120_000, 1_000] } as const;

/** Pick a business and the headline, photo and price all follow. Same pricing code as the full quote. */
export function Stage() {
  const [trade, setTrade] = useState(TRADES[0]), [touched, setTouched] = useState(false), [told, setTold] = useState("");
  const [covers, setCovers] = useState<CoverKey[]>(suggested(TRADES[0])), [amounts, setAmounts] = useState(DEFAULTS);
  const lines = linesFor({ covers, ...amounts }), total = lines.reduce((n, l) => n + l.annual, 0);
  const flip = (c: CoverKey) => setCovers((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const knob = (["workers", "property", "auto"] as const).find((k) => covers.includes(k));
  const pick = (t: string) => { setTrade(t); setCovers(suggested(t)); setAmounts(DEFAULTS); setTouched(true); };
  const tell = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("work")), t = tradeFrom(text); if (t) pick(t); setTold(t ? `Here's a typical price for a ${t.toLowerCase()}.` : "Pick the closest one above."); };
  return (
    <section className="hero">
      <h1>Instant insurance for <span key={touched ? trade : ""}>{touched ? TRADE_PLURALS[TRADES.indexOf(trade)].toLowerCase() : "every business"}</span></h1>
      <p>Pick your business. See your price. Be covered today.</p>
      <div className="tabs" role="group" aria-label="Your business">{TRADES.map((t) => <button type="button" key={t} aria-pressed={t === trade} onClick={() => pick(t)}>{t}</button>)}</div>
      <form className="tell" onSubmit={tell}><input name="work" required maxLength={80} aria-label="Tell us what you do" placeholder="Or tell us: I'm a plumber" /><button className="btn line">Show my price</button><p role="status">{told}</p></form>
      <div className="stage">
        <div className="frames">{TRADES.map((t) => <Photo key={t} name={photoFor(t)} w={1500} h={1000} className={t === trade ? "on" : ""} decorative={t !== trade} />)}<Film key={trade} trade={trade} /></div>
        <section className="instant" aria-label="Instant quote">
          <ul>{COVERS.map((c) => { const l = lines.find((x) => x.product === c); return <li key={c}><button type="button" aria-pressed={!!l} onClick={() => flip(c)}><Icon n={c} /><span>{PRODUCTS[c].label}</span><b>{l ? usd(l.annual) : "Add"}</b></button></li>; })}</ul>
          {knob ? (() => { const [label, field, min, max, step] = KNOBS[knob]; return <label className="knob"><span>{label}<b>{usd(amounts[field])}</b></span><input type="range" className="slide" min={min * 100} max={max * 100} step={step * 100} value={amounts[field]} onChange={(e) => setAmounts({ ...amounts, [field]: Number(e.target.value) })} /></label>; })() : <p className="fine">{covers.length ? "Standard limits. You can raise them next." : "Add a cover to see a price."}</p>}
          <div className="total"><span>Per year</span><b data-total={total}><Count value={total} show={usd} /></b></div>
          <Link className="btn" href={`/get-started?trade=${encodeURIComponent(trade)}`}>Get my instant quote</Link>
        </section>
      </div>
    </section>
  );
}
