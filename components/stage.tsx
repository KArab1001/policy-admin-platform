"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, annualPremium, money, proRata, usd, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, TRADES, linesFor, suggested, tradeFrom, type CoverKey } from "@/lib/quote";
import type { Band } from "@/lib/line";
import { Count } from "./count";
import { Film } from "./film";
import { Photo, photoFor } from "./photo";
import { PolicyLine } from "./policy-line";

const BUY = 120, STOP = 300;
/** Say what you do and a year of cover draws itself. Same pricing code as the real quote. */
export function Stage({ rates }: { rates: Rates }) {
  const [trade, setTrade] = useState("Retail shop"), [told, setTold] = useState(""), [covers, setCovers] = useState<CoverKey[]>(suggested("Retail shop"));
  const [van, setVan] = useState(false), [stop, setStop] = useState(false);
  const lines = linesFor({ covers, ...DEFAULTS }, rates), total = lines.reduce((n, l) => n + l.annual, 0);
  const pick = (t: string) => { setTrade(t); setCovers(suggested(t)); setVan(false); setStop(false); };
  const flip = (c: CoverKey) => setCovers((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const tell = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("work")), t = tradeFrom(text); if (t) pick(t); setTold(t ? `Here's a typical year for a ${t.toLowerCase()}.` : "Pick the closest one below."); };
  const VAN = annualPremium(DEFAULTS.vehicle, rates.auto), to = stop ? STOP : 365;
  const bands: Band[] = lines.map((l) => ({ key: l.product, label: PRODUCTS[l.product].label, annual: l.annual, from: 0, to, until: 365 }));
  if (van) bands.push({ key: "van", label: "New van", annual: VAN, from: BUY, to, until: 365 });
  const extra = van ? proRata(VAN, 365 - BUY, 365) : 0;
  const billed = total + extra, used = lines.reduce((n, l) => n + proRata(l.annual, STOP, 365), 0) + (van ? proRata(VAN, STOP - BUY, 365) : 0);
  return (
    <section className="hero">
      <div className="opening">
        <div className="say1"><h1>Business insurance you can see</h1><p>Tell us what you do. We'll draw your year and show what every day costs.</p>
          <form className="tell" onSubmit={tell}><label className="sr" htmlFor="work">What do you do?</label><input id="work" name="work" required maxLength={80} placeholder="I run a flower shop" /><button className="btn">Show my year</button><p role="status">{told}</p></form>
          <div className="tabs" role="group" aria-label="Your business">{TRADES.map((t) => <button type="button" key={t} aria-pressed={t === trade} onClick={() => { pick(t); setTold(""); }}>{t}</button>)}</div></div>
        <div className="frames">{TRADES.map((t) => <Photo key={t} name={photoFor(t)} w={1500} h={1000} className={t === trade ? "on" : ""} decorative={t !== trade} />)}<Film key={trade} trade={trade} /></div>
      </div>
      <div className="yearsheet">
        <div className="yearhead"><div><small>{trade}, for a year</small><b className="figure" data-total={total}><Count value={total} show={usd} /></b></div>
          <div className="toggles" role="group" aria-label="What's covered">{COVERS.map((c) => <button type="button" key={c} aria-pressed={covers.includes(c)} onClick={() => flip(c)}>{PRODUCTS[c].label}</button>)}</div>
          <Link className="btn" href={`/get-started?trade=${encodeURIComponent(trade)}`}>Get my price</Link></div>
        <PolicyLine bands={bands} span={365} max={Math.max(total + VAN, 300_000)} label={`A year of cover for ${usd(total)}.${van ? " A van is added on day 121." : ""}${stop ? " Cancelled after 300 days." : ""}`} />
        <div className="ends"><span>Day 1</span><span>Day 365</span></div>
        <div className="whatif"><span>What if you</span>
          <button type="button" aria-pressed={van} onClick={() => setVan(!van)}>buy a van on day 121</button><button type="button" aria-pressed={stop} onClick={() => setStop(!stop)}>cancel after 300 days</button>
          <p role="status">{stop ? <><b>{money(billed - used)} comes back</b> for the 65 days you didn't use.</> : van ? <><b>{money(extra)} is added</b> for the 245 days left. Your first bill doesn't change.</> : lines.length ? "The taller the block, the more a day costs. The longer it is, the more days you get." : "Turn on a cover to see it here."}</p></div>
      </div>
    </section>
  );
}
