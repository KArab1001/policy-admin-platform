"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addDays, daysBetween, money, niceDate, plural, priceCancel, usd } from "@/lib/pricing";

export type Flown = { id: string; name: string; product: string; annual: number; billed: number; effective_date: string; ended_on: string | null };
export type Flight = { start: string; rated: string; end: string; balance: number };
/** Money on a policy at the start of one day: what has been used, and what would come back if it stopped there. The same sums as canceling. */
export function standing(p: Flight, covers: Flown[], on: string) {
  const lines = covers.map((c) => priceCancel({ annual: c.annual, billed: c.billed, from: c.effective_date, cancelOn: on, termStart: p.rated, termEnd: p.end, to: c.ended_on ?? undefined }));
  return { earned: lines.reduce((n, x) => n + x.earned, 0), after: p.balance + lines.reduce((n, x) => n + x.amount, 0) };
}

/** Where the path starts and stops across the picture, and how high it climbs, in percent. */
const A = 5, Z = 95, LOW = 88, RISE = 66;
const xOf = (f: number) => A + (Z - A) * f, yOf = (f: number) => LOW - RISE * 4 * f * (1 - f) * 0.92;
const short = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

/** A policy year as a flight. The rocket is on today. Drag it, or use the arrow keys, to see any other day.
 *  With `onDay` it picks a date for a form, and the form decides which day is shown. */
export function Term({ policy: p, covers, today, day: held, onDay }: { policy: Flight; covers: Flown[]; today: string; day?: string; onDay?: (d: string) => void }) {
  const days = daysBetween(p.start, p.end), now = Math.min(days - 1, Math.max(0, daysBetween(p.start, today)));
  const [own, setOwn] = useState(now), [shown, setShown] = useState(now), [wide, setWide] = useState(1100), box = useRef<HTMLDivElement>(null), raf = useRef(0);
  const at: number = held ? Math.min(days - 1, Math.max(0, daysBetween(p.start, held))) : own, on = addDays(p.start, at);
  const set = (n: number) => { cancelAnimationFrame(raf.current); raf.current = 0; setOwn(n); setShown(n); onDay?.(addDays(p.start, n)); };
  useEffect(() => { const o = new ResizeObserver(([e]) => setWide(e.contentRect.width)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const first = useRef(at);
  // One take-off when the page opens, then it stays where it is put.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const began = performance.now(), goal = first.current, run = (t: number) => { const u = Math.min(1, (t - began) / 1500); setShown(goal * (1 - (1 - u) ** 3)); raf.current = u < 1 ? requestAnimationFrame(run) : 0; };
    raf.current = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf.current);
  }, []);
  const f = (held && !raf.current ? at : shown) / days, x = xOf(f), y = yOf(f), high = wide < 600 ? 170 : 220;
  const tilt = (Math.atan2((-RISE * 0.92 * 4 * (1 - 2 * f) * high) / 100, ((Z - A) * wide) / 100) * 180) / Math.PI;
  const path = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => a + ((b - a) * i) / 40).map((q, i) => `${i ? "L" : "M"}${xOf(q).toFixed(2)} ${yOf(q).toFixed(2)}`).join("");
  const s = standing(p, covers, on), starts = [...new Set(covers.filter((c) => c.ended_on !== c.effective_date).map((c) => c.effective_date))].sort();
  const months = Array.from({ length: 12 }, (_, i) => { const [yy, m] = p.start.split("-").map(Number); return new Date(Date.UTC(yy, m + i, 1)).toISOString().slice(0, 10); }).filter((d) => d < p.end);
  return <section className="term" aria-label="Policy term">
    <div className="readout">
      <div className="lead"><p>{at === now ? "Today" : at < now ? "Past day" : "Later day"}{at !== now && !held && <button type="button" onClick={() => set(now)}>Today</button>}</p><b>{niceDate(on)}</b><small>Day {at + 1} of {days}, {plural(days - at, "day")} left. Drag the rocket to {onDay ? "pick" : "see"} another day.</small></div>
      <div><p>Premium used</p><b>{money(s.earned)}</b></div>
      <div><p>{s.after > 0 ? "Due if canceled" : "Refund if canceled"}</p><b>{money(Math.abs(s.after))}</b></div>
    </div>
    <div className="arc" ref={box}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={path(f, 1)} className="ahead" vectorEffect="non-scaling-stroke" /><path d={path(0, f)} className="flown" vectorEffect="non-scaling-stroke" /></svg>
      {starts.map((d) => { const q = Math.max(0, daysBetween(p.start, d)) / days, here = covers.filter((c) => c.effective_date === d && c.ended_on !== d), later = d > p.start; return <span key={d} className={`stop${later ? " later" : ""}${q <= f ? " on" : ""}`} style={{ left: `${xOf(q)}%`, top: `${yOf(q)}%` }}><span title={here.map((c) => c.name).join(", ")}>{here.slice(0, 5).map((c) => <img key={c.id} src={`/sky/${c.product}.webp`} alt="" />)}</span>{later && <small>{here.map((c) => c.name).join(", ")}, from {niceDate(d).split(",")[0]}</small>}</span>; })}
      <img className="ship" src="/film/voyage-rocket.webp" alt="" style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${tilt}deg)` }} />
      <input type="range" min={0} max={days - 1} value={at} onChange={(e) => set(Number(e.target.value))} aria-label={onDay ? "Cancellation date" : "Day of the policy term"} aria-valuetext={`${niceDate(on)}. ${money(s.earned)} used. ${money(Math.abs(s.after))} ${s.after > 0 ? "due" : "refund"} if canceled.`} />
    </div>
    <div className="months" aria-hidden="true">{months.map((d) => <span key={d} style={{ left: `${xOf(daysBetween(p.start, d) / days)}%` }}>{short(d)}</span>)}</div>
  </section>;
}

/** The broker's book for the next year. Each client is a light on the day their policy renews. The bigger the premium, the bigger and higher the light. */
export function Book({ clients, today, open }: { clients: { id: string; name: string; on: string; premium: number }[]; today: string; open: number }) {
  const list = [...clients].sort((a, b) => b.premium - a.premium), top = list[0]?.premium ?? 1, total = list.reduce((n, c) => n + c.premium, 0), span = 366;
  const x = (d: string) => 3 + 90 * Math.min(1, Math.max(0, daysBetween(today, d) / span));
  const [y0, m0] = today.split("-").map(Number), months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y0, m0 + i, 1)).toISOString().slice(0, 10));
  return <section className="term sky2" aria-label="Renewals in the next 12 months">
    <div className="readout"><div className="lead"><p>Annual premium on your book</p><b>{usd(total)}</b><small>{list.length} {list.length === 1 ? "policy" : "policies"} renewing in the next 12 months</small></div></div>
    <ul className="lights"><li className="window" aria-hidden="true" style={{ width: `${x(addDays(today, open)) - 3}%` }}><small>Open to renew</small></li>
      {list.map((c, i) => { const r = 7 + 13 * Math.sqrt(c.premium / top), px = x(c.on); return <li key={c.id} className={px > 72 ? "l" : ""} style={{ left: `${px}%`, top: `${list.length < 2 ? 40 : 14 + (66 * i) / (list.length - 1)}%` }}><Link href={`/broker/clients/${c.id}`}><i style={{ width: r, height: r }} />{i < 7 ? <span><b>{c.name}</b><small>{niceDate(c.on)}, {usd(c.premium)}</small></span> : <span className="sr">{c.name}, {niceDate(c.on)}</span>}</Link></li>; })}</ul>
    <div className="months" aria-hidden="true">{months.map((d) => <span key={d} style={{ left: `${x(d)}%` }}>{short(d)}</span>)}</div>
  </section>;
}
