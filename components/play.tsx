"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS, usd, type Rates } from "@/lib/pricing";
import type { CoverKey } from "@/lib/quote";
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

const STEPS = [["Tell us what happened", "Pick the cover, say what happened and roughly what it cost."], ["Watch it move", "See when someone picks it up, and what they checked."], ["See what we'd pay, and why", "Your estimate, less the first $1,000."]] as const;
export type SampleClaim = { id: string; text: string; estimate: number };
const PIPE: SampleClaim = { id: "C-2048", text: "A pipe burst overnight. The stock room is flooded.", estimate: 900_000 }, FIRST = 100_000;
export function ClaimSteps({ claim = PIPE }: { claim?: SampleClaim }) {
  const [at, setAt] = useState(0);
  return (
    <div className="walk">
      <ol>{STEPS.map(([t, d], i) => <li key={t}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><b>{t}</b><span>{d}</span></button></li>)}</ol>
      <div className="screen" aria-live="polite"><div key={at}>
        {at === 0 && <><h3>Report a claim</h3><small>Which cover?</small><p className="field">Commercial property</p><small>What happened?</small><p className="field tall">{claim.text}</p><button type="button" className="btn" onClick={() => setAt(1)}>Send it</button></>}
        {at === 1 && <><h3>Claim {claim.id} <span className="tag">In review</span></h3><ol className="track3"><li className="done">Reported</li><li className="done"><b>In review</b></li><li>Decided</li></ol><dl className="lines"><div><dt>Happened on</dt><dd>Dec 3, 2026</dd></div><div><dt>Cover that day</dt><dd>In force</dd></div><div><dt>Your estimate</dt><dd>{usd(claim.estimate)}</dd></div></dl><button type="button" className="btn line" onClick={() => setAt(2)}>See the decision</button></>}
        {at === 2 && <><h3>Claim {claim.id} <span className="tag ok">Approved</span></h3><small>We'd pay</small><b className="figure">{usd(claim.estimate - FIRST)}</b><dl className="lines"><div><dt>Your estimate</dt><dd>{usd(claim.estimate)}</dd></div><div><dt>You pay first</dt><dd>−{usd(FIRST)}</dd></div></dl><Link className="btn" href="/claims">How claims work</Link></>}
      </div></div>
    </div>
  );
}
