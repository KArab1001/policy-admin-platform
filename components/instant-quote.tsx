"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, usd } from "@/lib/pricing";
import { COVERS, DEFAULTS, TRADES, linesFor, suggested, type CoverKey } from "@/lib/quote";
import { Icon } from "./icons";

/** A real price from the same engine as the full quote, using typical amounts for the business. */
export function InstantQuote() {
  const [trade, setTrade] = useState(TRADES[0]), [covers, setCovers] = useState<CoverKey[]>(suggested(TRADES[0]));
  const lines = linesFor({ covers, ...DEFAULTS }), total = lines.reduce((n, l) => n + l.annual, 0);
  const flip = (c: CoverKey) => setCovers((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  return (
    <section className="instant" aria-label="Instant quote">
      <div className="picks" role="group" aria-label="Your business">{TRADES.map((t) => <button type="button" key={t} aria-pressed={t === trade} onClick={() => { setTrade(t); setCovers(suggested(t)); }}>{t}</button>)}</div>
      <ul>{COVERS.map((c) => { const l = lines.find((x) => x.product === c); return <li key={c}><button type="button" aria-pressed={!!l} onClick={() => flip(c)}><Icon n={c} /><span>{PRODUCTS[c].label}</span><b>{l ? usd(l.annual) : "Add"}</b></button></li>; })}</ul>
      <div className="total" aria-live="polite"><span>Per year</span><b key={total}>{usd(total)}</b></div>
      <Link className="btn go" href={`/get-started?trade=${encodeURIComponent(trade)}`}>Get my instant quote</Link>
      <p className="fine">Example amounts. Set yours next.</p>
    </section>
  );
}
