"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRODUCTS, basisOf, usd, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, LIMITS, TRADES, linesFor, suggested, type CoverKey } from "@/lib/quote";
import { Count } from "./count";
import { Photo } from "./photo";
import { PolicyLine } from "./policy-line";
import { Range } from "./range";

const ABOUT: Record<CoverKey, { pays: string; not: string; field: "property" | "liability" | "vehicle" | "payroll" | "cyber"; move?: [number, number, number] }> = {
  property: { pays: "fire, smoke, theft and burst pipes.", not: "floods and earthquakes.", field: "property", move: [20_000, 500_000, 5_000] },
  liability: { pays: "a customer getting hurt, or damage to their things.", not: "injuries to your own staff.", field: "liability" },
  auto: { pays: "crashes, theft and damage.", not: "vehicles you haven't listed.", field: "vehicle", move: [5_000, 150_000, 1_000] },
  workers: { pays: "medical bills and lost wages.", not: "injuries outside work.", field: "payroll", move: [20_000, 1_000_000, 10_000] },
  cyber: { pays: "getting back on your feet after a hack or data leak.", not: "worn-out computers.", field: "cyber" },
};
/** Build a policy and watch it stack up. What you choose carries on into the quote. */
export function Build({ rates, today }: { rates: Rates; today: string }) {
  const [trade, setTrade] = useState<string>("Restaurant"), [covers, setCovers] = useState<CoverKey[]>(suggested("Restaurant")), [v, setV] = useState({ ...DEFAULTS }), go = useRouter();
  const lines = linesFor({ covers, ...v }, rates), total = lines.reduce((n, l) => n + l.annual, 0), alone = (c: CoverKey) => linesFor({ covers: [c], ...v }, rates)[0].annual;
  const flip = (c: CoverKey) => setCovers((x) => COVERS.filter((k) => (k === c ? !x.includes(c) : x.includes(k))));
  const next = () => {
    try { sessionStorage.setItem("corgi-quote", JSON.stringify({ trade, step: 1, a: { state: "CA", ...v, vehicleName: "", start: today, covers } })); } catch { /* private mode: they start at the first question */ }
    go.push(`/get-started?trade=${encodeURIComponent(trade)}`);
  };
  return (
    <section className="build">
      <div className="buildtop"><h1>Stack up your cover</h1><p>Five kinds, one policy, one bill. Pick your business, then change anything.</p>
        <div className="tabs" role="group" aria-label="Your business">{TRADES.map((t) => <button type="button" key={t} aria-pressed={t === trade} onClick={() => { setTrade(t); setCovers(suggested(t)); }}>{t}</button>)}</div></div>
      <ul>{COVERS.map((c) => { const x = ABOUT[c], on = covers.includes(c), amount = v[x.field]; return (
        <li key={c} id={c} className={`t-${c} ${on ? "on" : ""}`}><Photo name={c} w={480} h={480} decorative />
          <div className="what"><h2>{PRODUCTS[c].label}</h2><p><b>Pays for</b> {x.pays}</p><p><b>Doesn't pay for</b> {x.not}</p>
            {on && (x.move ? <label className="knob"><span>{basisOf(c)}<b>{usd(amount)}</b></span><Range min={x.move[0]} max={x.move[1]} step={x.move[2]} value={amount / 100} onChange={(e) => setV({ ...v, [x.field]: Number(e.target.value) * 100 })} /></label>
              : <div className="pickone" role="group" aria-label={`${PRODUCTS[c].label} limit`}><span>{basisOf(c)}</span>{LIMITS[c as "liability" | "cyber"].map((n) => <button type="button" key={n} aria-pressed={amount === n} onClick={() => setV({ ...v, [x.field]: n })}>{usd(n)}</button>)}</div>)}</div>
          <div className="cost"><b>{usd(alone(c))}</b><small>a year</small><button type="button" className="switch" role="switch" aria-checked={on} aria-label={PRODUCTS[c].label} onClick={() => flip(c)}><i /></button></div></li>); })}</ul>
      <aside aria-label="Your policy"><div className="stay"><small>{trade}, for a year</small><b className="figure" data-total={total}><Count value={total} show={usd} /></b>
        {lines.length ? <PolicyLine bands={lines.map((l) => ({ key: l.product, tone: l.product, label: PRODUCTS[l.product].label, annual: l.annual, from: 0, to: 365, until: 365 }))} span={365} max={Math.max(total, 250_000)} label={`Your policy: ${usd(total)} a year.`} /> : <div className="pline empty"><p>Switch on a cover to see it here.</p></div>}
        <div className="ends"><span>First day</span><span>Last day</span></div>
        <button type="button" className="btn" disabled={!lines.length} onClick={next}>Carry on with this</button><p className="fine">About ${(total / 36500).toFixed(2)} a day. Made-up prices for this demo.</p></div></aside>
    </section>
  );
}
