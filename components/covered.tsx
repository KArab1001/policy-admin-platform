"use client";
import { useState } from "react";
import Link from "next/link";
import { EVENTS, check, type Held } from "@/lib/events";
import { PRODUCTS } from "@/lib/pricing";
import { DEFAULTS, TRADES, suggested } from "@/lib/quote";

const VALUE = { property: DEFAULTS.property, liability: DEFAULTS.liability, auto: DEFAULTS.vehicle, workers: DEFAULTS.payroll, cyber: DEFAULTS.cyber };
/** Pick something that could go wrong and see what the policy does about it. */
export function Covered({ held, addTo, level = 2 }: { held?: Held[]; addTo?: string; level?: 2 | 3 }) {
  const [trade, setTrade] = useState(TRADES[0]), [key, setKey] = useState(EVENTS[0].key), H = `h${level}` as "h2";
  const mine = held ?? suggested(trade).map((p) => ({ product: p, name: PRODUCTS[p].label, value: VALUE[p] })), a = check(key, mine);
  return (
    <section className="covered">
      <H>Am I covered if…</H>
      {!held && <label className="trade">Your business<select value={trade} onChange={(e) => setTrade(e.target.value)}>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label>}
      <div className="events" role="group" aria-label="What could happen">{EVENTS.map((e) => <button type="button" key={e.key} aria-pressed={e.key === key} onClick={() => setKey(e.key)}>{e.label}</button>)}</div>
      <div className={a.yes ? "answer yes" : "answer no"} aria-live="polite"><b>{a.title}</b><p>{a.text}</p>
        {a.add && (addTo ? <Link href={`${addTo}?kind=${a.add}`}>Add {PRODUCTS[a.add].label.toLowerCase()} and see the price</Link> : !held && <p>You can add it when you get a quote.</p>)}</div>
      <p className="fine">{held ? "From your policy as it stands today. " : `Using the cover we'd suggest for a ${trade.toLowerCase()}. `}A real claim is decided on what happened.</p>
    </section>
  );
}
