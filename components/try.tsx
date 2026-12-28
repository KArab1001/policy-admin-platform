"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PRODUCTS, basisOf, money, proRata, usd } from "@/lib/pricing";
import type { CoverKey } from "@/lib/quote";
import { Count } from "./count";
import { Photo } from "./photo";

const Slide = ({ label, shown, ...x }: { label: string; shown: string; min: number; max: number; step: number; value: number; set: (n: number) => void }) => {
  const { set, ...rest } = x;
  return <label className="knob"><span>{label}<b>{shown}</b></span><input type="range" className="slide" {...rest} onChange={(e) => set(Number(e.target.value))} /></label>;
};

/** What a broker would make in a year. Same 10% the broker portal uses. */
export function Earn() {
  const [clients, setClients] = useState(20), [each, setEach] = useState(4000);
  return <div className="try"><div className="slip"><small>You'd earn in a year</small><b className="figure"><Count value={clients * each * 10} show={usd} /></b>
    <Slide label="Clients" shown={String(clients)} min={1} max={100} step={1} value={clients} set={setClients} />
    <Slide label="Each pays, a year" shown={usd(each * 100)} min={500} max={15000} step={500} value={each} set={setEach} /></div></div>;
}

const YEAR = 294_000, USED = 200, BACK = YEAR - proRata(YEAR, USED, 365);
const JOBS = [["Quote", "Three steps, or email your client a link."], ["Issue", "Cover starts at once. An underwriter checks past claims first."], ["Change", "See the cost before you agree to it."], ["Cancel", "Unused days go back. There's no fee."]] as const;
/** One sample client followed from quote to cancellation. */
export function BrokerDay() {
  const [at, setAt] = useState(0), next = (t: string) => <button type="button" className="btn line" onClick={() => setAt(at + 1)}>{t}</button>;
  return (
    <div className="walk four"><ol>{JOBS.map(([t, d], i) => <li key={t}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><b>{t}</b><span>{d}</span></button></li>)}</ol>
      <div className="screen" aria-live="polite"><div key={at}>
        {at === 0 && <><h3>Harvest House Cafe <span className="tag">Quote</span></h3><small>Price for the year</small><b className="figure">$1,940</b><dl className="lines"><div><dt>Commercial property</dt><dd>$1,440</dd></div><div><dt>General liability</dt><dd>$500</dd></div></dl>{next("Issue it")}</>}
        {at === 1 && <><h3>Harvest House Cafe <span className="tag ok">Covered</span></h3><small>You earn</small><b className="figure">$194</b><dl className="lines"><div><dt>First bill</dt><dd>$1,940</dd></div><div><dt>Your 10%</dt><dd>$194</dd></div></dl>{next("Raise a limit")}</>}
        {at === 2 && <><h3>More liability cover</h3><small>Extra for a full year</small><b className="figure">$1,000</b><dl className="lines"><div><dt>Limit was</dt><dd>$1,000,000</dd></div><div><dt>Limit now</dt><dd>$3,000,000</dd></div><div><dt>New yearly price</dt><dd>{usd(YEAR)}</dd></div></dl>{next("Cancel it instead")}</>}
        {at === 3 && <><h3>Cancelled after {USED} days</h3><small>Your client gets back</small><b className="figure">{money(BACK)}</b><dl className="lines"><div><dt>Paid for the year</dt><dd>{money(YEAR)}</dd></div><div><dt>{USED} days used</dt><dd>−{money(YEAR - BACK)}</dd></div></dl><Link className="btn" href="/signin?as=broker">Try it with a sample client</Link></>}
      </div></div></div>
  );
}

type About = { k: CoverKey; pays: string; not: string; start: number; min: number; max: number; step: number; rate: number };
/** One cover, its photo, and a price that moves with the amount. */
export function CoverRow({ k, pays, not, start, min, max, step, rate }: About) {
  const [v, setV] = useState(start);
  return <li id={k}><div className="shot"><Photo name={k} w={1100} h={800} /></div><div><h2>{PRODUCTS[k].label}</h2><p><b>Pays for</b> {pays}</p><p><b>Doesn't pay for</b> {not}</p>
    <div className="yearly"><b className="figure"><Count value={Math.round((v * 100 * rate) / 10_000)} show={usd} /></b><span>a year</span></div>
    <Slide label={basisOf(k)} shown={usd(v * 100)} min={min} max={max} step={step} value={v} set={setV} /></div></li>;
}

const READY = ["Your login", "Which cover it's for", "The day it happened", "What happened", "A rough cost"];
/** Counts the boxes on the page itself, so ticks made before the page finished loading still count. */
export function Ready() {
  const box = useRef<HTMLDivElement>(null), [done, setDone] = useState(0);
  const count = () => setDone(box.current?.querySelectorAll("input:checked").length ?? 0);
  useEffect(count, []);
  return <div className="ready" ref={box}><p role="status"><b>{done === READY.length ? "You're ready to report it" : `${done} of ${READY.length} ready`}</b></p><div className="meter" aria-hidden="true"><i style={{ transform: `scaleX(${done / READY.length})` }} /></div>
    {READY.map((t) => <label key={t}><input type="checkbox" onChange={count} />{t}</label>)}</div>;
}
