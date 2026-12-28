"use client";
import { useState } from "react";
import { savePrices } from "@/app/actions";
import { PRODUCTS, basisOf, pct, usd, type ProductKey, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, TRADES, suggested, totalFor } from "@/lib/quote";
import { Go } from "./ui";

export type Book = { product: ProductKey; value: number; annual: number }[];
const move = (was: number, now: number) => (was === now ? "No change" : `${now > was ? "Up" : "Down"} ${Math.abs(((now - was) / was) * 100).toFixed(1)}%`);
const read = (t: string) => (/^\d{1,2}(\.\d{1,2})?$/.test(t.trim()) ? Math.round(Number(t) * 100) : null);

/** What the new prices would do, before anyone pays them. Uses the same code as a real quote. */
export function PriceTest({ live, next, book, held }: { live: Rates; next: Rates; book: Book; held: number }) {
  const now = book.reduce((n, b) => n + b.annual, 0), then = book.reduce((n, b) => n + b.annual + Math.round((b.value * (next[b.product] - live[b.product])) / 10_000), 0);
  return <div className="pricetest"><h3>What it would do</h3>
    <div className="scroll"><table><thead><tr><th scope="col">Typical business</th><th scope="col" className="r">Now</th><th scope="col" className="r">New</th><th scope="col" className="r">Change</th></tr></thead>
      <tbody>{TRADES.map((t) => { const a = { covers: suggested(t), ...DEFAULTS }, x = totalFor(a, live), y = totalFor(a, next); return <tr key={t}><th scope="row">{t}</th><td className="r">{usd(x)}</td><td className="r"><b>{usd(y)}</b></td><td className="r">{move(x, y)}</td></tr>; })}</tbody></table></div>
    <p><b>If every customer renewed today:</b> {usd(now)} a year becomes {usd(then)}.</p>
    <p className="fine">Nobody's price changes now. Policies already sold keep theirs, and {held === 1 ? "1 open quote keeps its price" : `${held} open quotes keep their price`} for the 30 days we promised.</p></div>;
}
export function PriceEditor({ live, start, reason = "", book, held }: { live: Rates; start: Rates; reason?: string; book: Book; held: number }) {
  const [text, setText] = useState(() => Object.fromEntries(Object.entries(start).map(([k, v]) => [k, (v / 100).toFixed(2)])) as Record<keyof Rates, string>);
  const next = Object.fromEntries(Object.entries(text).map(([k, t]) => [k, read(t) ?? live[k as keyof Rates]])) as Rates;
  const Rate = (k: keyof Rates, name: string, hint: string) => <label key={k} className="rate"><span>{name}<small>{hint}</small></span><span className="pc"><input name={k} required inputMode="decimal" pattern="\d{1,2}(\.\d{1,2})?" title="A number with up to 2 decimals, like 1.25" value={text[k]} onChange={(e) => setText({ ...text, [k]: e.target.value })} aria-describedby={`was-${k}`} /><i aria-hidden="true">%</i></span><small id={`was-${k}`} className={next[k] !== live[k] ? "changed" : ""}>{next[k] !== live[k] ? `Was ${pct(live[k])}` : "Same as now"}</small></label>;
  return <form action={savePrices} className="pricer"><div className="stack">
      {COVERS.map((c) => Rate(c, PRODUCTS[c].label, `Yearly, on ${basisOf(c) === "Insured for" ? "the amount insured" : `the ${basisOf(c).toLowerCase()}`}`))}
      {Rate("noSprinklers", "Extra for no sprinklers", "Added to commercial property")}
      <label>Why is it changing?<textarea name="reason" required maxLength={300} rows={2} defaultValue={reason} placeholder="Repairs cost more this year" /></label><Go>Save draft</Go></div>
    <PriceTest live={live} next={next} book={book} held={held} /></form>;
}
