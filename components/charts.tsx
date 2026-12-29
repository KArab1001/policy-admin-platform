"use client";
import { useState } from "react";

// Plain HTML and SVG, so the charts stretch with the page. Every number in a tooltip is also in the table underneath.
const usd = (c: number) => "$" + Math.round(c / 100).toLocaleString("en-US");
const short = (c: number) => (c >= 1_000_000 ? `$${+(c / 100_000).toFixed(1)}K` : usd(c));
const day = (d: string, year = false) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", ...(year && { year: "numeric" }), timeZone: "UTC" });
const month = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

function scale(max: number) {
  const rough = Math.max(max, 100_00) / 3, p = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map((n) => n * p).find((s) => s >= rough)!;
  const top = Math.ceil(Math.max(max, 1) / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
function Grid({ ticks, top }: { ticks: number[]; top: number }) {
  return <>{ticks.map((t) => <span key={t} className="gridline" style={{ bottom: `${(t / top) * 100}%` }}><small>{short(t)}</small></span>)}</>;
}
function Numbers({ head, rows }: { head: [string, string]; rows: [string, number][] }) {
  return <details className="numbers"><summary>Data</summary><table><thead><tr><th scope="col">{head[0]}</th><th scope="col" className="r">{head[1]}</th></tr></thead>
    <tbody>{rows.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="r">{usd(b)}</td></tr>)}</tbody></table></details>;
}

export function Line({ points, name }: { points: { day: string; value: number }[]; name: string }) {
  const [at, setAt] = useState<number | null>(null), n = points.length - 1, { top, ticks } = scale(Math.max(...points.map((p) => p.value)));
  const x = (i: number) => (i / n) * 100, y = (v: number) => 100 - (v / top) * 100, on = at ?? n, p = points[on];
  const path = points.map((q, i) => (i ? `H${x(i)}V${y(q.value)}` : `M0 ${y(q.value)}`)).join("");
  const marks = [0, 1, 2, 3].map((i) => Math.round((i / 3) * n)), rows = points.filter((_, i) => (n - i) % (n > 100 ? 30 : 7) === 0);
  return <><div className="readout" aria-hidden="true"><div className="lead"><p>{name}</p><b>{usd(p.value)}</b><small>{at === null ? `Today, from ${usd(points[0].value)} on ${day(points[0].day, true)}` : day(p.day, true)}</small></div></div>
  <div className="plot" tabIndex={0} role="slider" aria-label={`${name}. Use the arrow keys to move through the days.`} aria-valuemin={0} aria-valuemax={n} aria-valuenow={on} aria-valuetext={`${usd(p.value)} on ${day(p.day, true)}`}
    onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n, Math.round(((e.clientX - r.left) / r.width) * n)))); }} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
    onKeyDown={(e) => { const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7, Home: -n, End: n }[e.key]; if (by) { e.preventDefault(); setAt(Math.max(0, Math.min(n, on + by))); } }}>
    <Grid ticks={ticks} top={top} />
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={`${path}L100 100L0 100Z`} className="wash" /><path d={path} className="stroke" vectorEffect="non-scaling-stroke" /></svg>
    {at !== null && <i className="hair" style={{ left: `${x(at)}%` }} />}<i className="dot" style={{ left: `${x(on)}%`, top: `${y(p.value)}%` }} />
  </div><div className="xlabels" aria-hidden="true">{marks.map((i) => <span key={i}>{i === n ? "Today" : day(points[i].day)}</span>)}</div>
  <Numbers head={["Day", name]} rows={rows.map((q) => [day(q.day, true), q.value])} /></>;
}

export function Columns({ bars, name, monthly }: { bars: { from: string; to: string; value: number }[]; name: string; monthly: boolean }) {
  const { top, ticks } = scale(Math.max(...bars.map((b) => b.value))), last = (d: string) => new Date(Date.parse(d + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);
  const label = (b: { from: string; to: string }) => (monthly ? `${month(b.from)} ${b.from.slice(0, 4)}` : `${day(b.from)} to ${day(last(b.to), true)}`), every = bars.length > 6 ? 3 : 1;
  return <><div className="plot"><Grid ticks={ticks} top={top} /><div className="cols">{bars.map((b, i) => <div key={b.from} tabIndex={0} role="img" aria-label={`${label(b)}: ${usd(b.value)}`}><i style={{ height: `${(b.value / top) * 100}%` }} />
    <span className={`tip ${i > bars.length * 0.65 ? "l" : i < bars.length * 0.35 ? "s" : ""}`}><b>{usd(b.value)}</b>{label(b)}</span></div>)}</div></div>
    <div className="xlabels cells" aria-hidden="true">{bars.map((b, i) => <span key={b.from}>{(bars.length - 1 - i) % every === 0 ? (monthly ? month(b.from) : day(b.from)) : ""}</span>)}</div>
    <Numbers head={[monthly ? "Month" : "Week", name]} rows={bars.map((b) => [label(b), b.value])} /></>;
}
