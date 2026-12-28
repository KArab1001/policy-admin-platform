"use client";
import { useEffect, useRef, useState } from "react";
import { annualPremium, daily, money, proRata, usd, type ProductKey, type Rates } from "@/lib/pricing";
import type { Band } from "@/lib/line";
import { Count } from "./count";
import { Photo, type PhotoName } from "./photo";
import { ClaimSteps, type SampleClaim } from "./play";
import { PolicyLine } from "./policy-line";
import { Range } from "./range";

type Bit = { product: ProductKey; label: string; value: number };
type Example = {
  tab: string; name: string; icon: PhotoName; start: Bit[]; add: Bit;
  /** The five days: covered, something added, its date fixed, a claim, the end. */
  days: [number, number, number, number, number];
  covered: { title: string; photo: PhotoName; size: string }; added: { title: string; photo: PhotoName; its: string; size: string };
  fixed: { title: string; knob: string }; claim: { title: string } & SampleClaim; ended: { title: string; photo: PhotoName };
};
const EXAMPLES: Example[] = [
  { tab: "Flower shop", name: "a flower shop", icon: "bouquet", start: [{ product: "property", label: "The shop", value: 4_000_000 }, { product: "liability", label: "The public", value: 100_000_000 }], add: { product: "auto", label: "The van", value: 1_500_000 }, days: [1, 121, 130, 190, 300],
    covered: { title: "The shop is covered", photo: "bouquet", size: "A small shop with $40,000 of stock" }, added: { title: "They buy a van", photo: "van", its: "the van's", size: "It's a used van worth $15,000." }, fixed: { title: "The van really came earlier", knob: "Van cover began" },
    claim: { title: "A pipe bursts", id: "C-2048", text: "A pipe burst overnight. The stock room is flooded.", estimate: 900_000 }, ended: { title: "The shop closes", photo: "closing" } },
  { tab: "Restaurant", name: "a restaurant", icon: "pizza", start: [{ product: "property", label: "The restaurant", value: 6_000_000 }, { product: "liability", label: "The public", value: 100_000_000 }], add: { product: "workers", label: "The staff", value: 6_000_000 }, days: [1, 61, 75, 150, 270],
    covered: { title: "The restaurant is covered", photo: "counter", size: "A small place with $60,000 of equipment" }, added: { title: "They hire two part-time cooks", photo: "cook", its: "the staff's", size: "Their wages are $60,000 a year." }, fixed: { title: "The cooks really started earlier", knob: "Staff cover began" },
    claim: { title: "A pan catches fire", id: "C-2071", text: "A pan caught fire. The stove and hood are ruined.", estimate: 1_400_000 }, ended: { title: "They sell the restaurant", photo: "diners" } },
  { tab: "Builder", name: "a builder", icon: "Contractor", start: [{ product: "liability", label: "The public", value: 100_000_000 }, { product: "workers", label: "The crew", value: 6_000_000 }, { product: "auto", label: "The truck", value: 1_500_000 }], add: { product: "property", label: "The tool store", value: 2_000_000 }, days: [1, 151, 165, 220, 330],
    covered: { title: "The crew is covered", photo: "pair", size: "A two-person crew with $60,000 in wages and a $15,000 truck" }, added: { title: "They rent a tool store", photo: "plans", its: "the store's", size: "It holds $20,000 of tools." }, fixed: { title: "The lease really began earlier", knob: "Store cover began" },
    claim: { title: "The tools are stolen", id: "C-2093", text: "Someone broke into the store. The power tools are gone.", estimate: 650_000 }, ended: { title: "The last job is done", photo: "roof" } },
];

/** One business's year, with other businesses a click away. The picture stays in view and changes as you read, with the same sums as a real bill. */
export function Story({ rates }: { rates: Rates }) {
  const [n, setN] = useState(0), [at, setAt] = useState(0), [early, setEarly] = useState(7), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-50% 0px -49% 0px" });
    list.current?.querySelectorAll(":scope > li").forEach((x) => seen.observe(x));
    return () => seen.disconnect();
  }, []);
  const x = EXAMPLES[n], after = EXAMPLES[(n + 1) % EXAMPLES.length], show = (i: number) => { setN(i); setEarly(7); };
  const start = x.start.map((b) => ({ ...b, annual: annualPremium(b.value, rates[b.product]) })), ADD = annualPremium(x.add.value, rates[x.add.product]), BASE = start.reduce((s, b) => s + b.annual, 0);
  const began = x.days[1] - 1, left = 365 - began, stop = x.days[4];
  const first = proRata(ADD, left, 365), moved = proRata(ADD, left + early, 365), extra = moved - first;
  const used = start.reduce((s, b) => s + proRata(b.annual, stop, 365), 0) + proRata(ADD, stop - began + early, 365), back = BASE + moved - used;
  const billed = [BASE, BASE + first, BASE + moved, BASE + moved, used][at], to = at === 4 ? stop : 365, days = `${early} ${early === 1 ? "day" : "days"}`;
  const bands: Band[] = start.map((b) => ({ key: `${n}${b.product}`, tone: b.product, label: b.label, annual: b.annual, from: 0, to, until: 365 }));
  if (at >= 1) bands.push({ key: `${n}add`, tone: x.add.product, label: x.add.label, annual: ADD, from: at >= 2 ? began - early : began, to, until: 365 });
  const why = ["Paid on day 1.", `${money(first)} added for ${x.added.its} ${left} days.`, `${money(extra)} added for ${early} more ${early === 1 ? "day" : "days"}.`, "A claim doesn't change the price.", `${money(back)} came back. They paid for what they used.`][at];
  const step = (i: number, title: string, children: React.ReactNode, photo?: PhotoName) => <li key={i} data-i={i} className={i === at ? "now" : ""}><p className="dayno">Day {x.days[i]}</p><h3>{title}</h3>{children}{photo && <Photo key={photo} name={photo} w={1000} h={680} />}</li>;
  return (
    <>
      <div className="examples"><div><h2>See a whole year, by example</h2><p>Small, made-up businesses at our real rates. Bigger ones pay more.</p></div>
        <div className="egs" role="group" aria-label="Examples">{EXAMPLES.map((e, i) => <button type="button" key={e.tab} aria-pressed={i === n} onClick={() => show(i)}><Photo name={e.icon} w={112} h={112} decorative />{e.tab}</button>)}</div></div>
      <div className="year2">
        <div className="pin"><div className="pinned">
          <div className="egbar"><p role="status"><span className="egtag">Example {n + 1} of {EXAMPLES.length}</span> <b>{x.tab}</b></p><button type="button" className="btn line" aria-label={`Next example: ${after.tab}`} onClick={() => show((n + 1) % EXAMPLES.length)}>Next example <span aria-hidden="true">→</span></button></div>
          <div className="pinhead"><div><small>Day {x.days[at]}. Paid for the year</small><b className="figure" data-billed={billed}><Count value={billed} show={money} /></b></div><p>{why}</p></div>
          <PolicyLine key={n} bands={bands} span={365} today={x.days[at] - 1 || undefined} max={BASE + ADD * 1.15} label={`An example: the year of ${x.name}, on day ${x.days[at]}. ${why}`} />
          <div className="ends"><span>Day 1</span><span>Day 365</span></div>
        </div></div>
        <ol ref={list}>
          {step(0, x.covered.title, <p>{x.covered.size} pays {usd(BASE)} for the year, with $1,000,000 of cover if someone else gets hurt. The certificate is ready as soon as the payment goes through.</p>, x.covered.photo)}
          {step(1, x.added.title, <p>{x.added.size} Cover starts that day, and they pay for the {left} days left, at {daily(ADD)} a day. The first bill stays as it was.</p>, x.added.photo)}
          {step(2, x.fixed.title, <><p>Nobody starts again. Move the date and the difference goes on its own line. Try it.</p>
            <div className="slip"><label className="knob"><span>{x.fixed.knob}<b>{early === 0 ? `on day ${x.days[1]}` : `${days} earlier`}</b></span><Range min={0} max={30} value={early} onChange={(e) => setEarly(Number(e.target.value))} /></label>
              <dl className="lines"><div><dt>First bill, kept as it was</dt><dd>{money(first)}</dd></div><div><dt>{days} at {daily(ADD)}</dt><dd data-extra={extra}>+{money(extra)}</dd></div></dl></div></>)}
          {step(3, x.claim.title, <><p>They report it, watch it move, and see what we'd pay and why. Paying claims isn't built in this demo.</p><ClaimSteps key={n} claim={x.claim} /></>)}
          {step(4, x.ended.title, <p>They cancel with one form. {money(back)} comes back for the {365 - stop} days they didn't use, with no fee.</p>, x.ended.photo)}
        </ol>
      </div>
    </>
  );
}
