"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, money, annualPremium, daily, proRata, usd, type Rates } from "@/lib/pricing";
import type { CoverKey } from "@/lib/quote";
import { Count } from "./count";
import { Photo } from "./photo";

const PAYS: [CoverKey, string, number][] = [["property", "Fire, theft and burst pipes at your place.", 100_000], ["liability", "A customer gets hurt, or you break something of theirs.", 1_000_000], ["auto", "Crashes, theft and damage to your vehicle.", 40_000], ["workers", "Someone on your team gets hurt at work.", 100_000], ["cyber", "Hacks, stolen data and the clean-up.", 250_000]];

/** Five photos side by side. The one you point at, tap or tab to opens up. */
export function Covers({ rates }: { rates: Rates }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="doors">{PAYS.map(([k, text, value], i) => (
      <li key={k} className={i === open ? "open" : ""} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
        <Photo name={k} w={1100} h={900} decorative />
        <button type="button" aria-expanded={i === open} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}><span>{PRODUCTS[k].label}</span></button>
        <div className="note-card"><h3>{PRODUCTS[k].label}</h3><p>{text}</p><p><b>{usd((value * 100 * rates[k]) / 10_000)} a year</b> for {usd(value * 100)}</p><Link href={`/insurance#${k}`} tabIndex={i === open ? 0 : -1}>See what's covered</Link></div>
      </li>))}
    </ul>
  );
}

const DAYS = 245;
/** The change this whole product is about, small enough to try with one finger. */
export function TryDate({ rates }: { rates: Rates }) {
  const ANNUAL = annualPremium(4_000_000, rates.auto), BILLED = proRata(ANNUAL, DAYS, 365);
  const [early, setEarly] = useState(7), extra = proRata(ANNUAL, DAYS + early, 365) - BILLED;
  return (
    <div className="try">
      <div className="slip"><small>Extra to pay</small><b className="figure" data-extra={extra}><Count value={extra} show={money} /></b>
        <div className="shiftbar" aria-hidden="true"><span className="more" style={{ display: "block", width: `${early * 2.4}%`, height: "100%" }} /></div>
        <label className="knob"><span>Van cover began<b>{early === 0 ? "on the day we had" : `${early} ${early === 1 ? "day" : "days"} earlier`}</b></span><input type="range" className="slide" min={0} max={30} value={early} onChange={(e) => setEarly(Number(e.target.value))} /></label>
        <dl className="lines"><div><dt>First bill, kept as it was</dt><dd>{money(BILLED)}</dd></div><div><dt>{early} {early === 1 ? "day" : "days"} at {daily(ANNUAL)}</dt><dd>+{money(extra)}</dd></div><div><dt>New total</dt><dd>{money(BILLED + extra)}</dd></div></dl></div>
    </div>
  );
}

const STEPS = [["Tell us what happened", "Pick the cover, say what happened and roughly what it cost."], ["Watch it move", "See when someone picks it up, and what they checked."], ["See what we'd pay, and why", "Your estimate, less the first $1,000."]] as const;
export function ClaimSteps() {
  const [at, setAt] = useState(0);
  return (
    <div className="walk">
      <ol>{STEPS.map(([t, d], i) => <li key={t}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><b>{t}</b><span>{d}</span></button></li>)}</ol>
      <div className="screen" aria-live="polite"><div key={at}>
        {at === 0 && <><h3>Report a claim</h3><small>Which cover?</small><p className="field">Commercial property</p><small>What happened?</small><p className="field tall">A pipe burst overnight. The stock room is flooded.</p><button type="button" className="btn" onClick={() => setAt(1)}>Send it</button></>}
        {at === 1 && <><h3>Claim C-2048 <span className="tag">In review</span></h3><ol className="track3"><li className="done">Reported</li><li className="done"><b>In review</b></li><li>Decided</li></ol><dl className="lines"><div><dt>Happened on</dt><dd>Dec 3, 2026</dd></div><div><dt>Cover that day</dt><dd>In force</dd></div><div><dt>Your estimate</dt><dd>$9,000</dd></div></dl><button type="button" className="btn line" onClick={() => setAt(2)}>See the decision</button></>}
        {at === 2 && <><h3>Claim C-2048 <span className="tag ok">Approved</span></h3><small>We'd pay</small><b className="figure">$8,000</b><dl className="lines"><div><dt>Your estimate</dt><dd>$9,000</dd></div><div><dt>You pay first</dt><dd>−$1,000</dd></div></dl><Link className="btn" href="/claims">How claims work</Link></>}
      </div></div>
    </div>
  );
}
