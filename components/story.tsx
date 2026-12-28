"use client";
import { useEffect, useRef, useState } from "react";
import { annualPremium, daily, money, proRata, usd, type Rates } from "@/lib/pricing";
import type { Band } from "@/lib/line";
import { Count } from "./count";
import { Photo } from "./photo";
import { ClaimSteps } from "./play";
import { PolicyLine } from "./policy-line";
import { Range } from "./range";

const DAYS = [1, 121, 130, 190, 300];
/** One flower shop's year. The picture stays in view and changes as you read, with the same sums as a real bill. */
export function Story({ rates }: { rates: Rates }) {
  const [at, setAt] = useState(0), [early, setEarly] = useState(7), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-50% 0px -49% 0px" });
    list.current?.querySelectorAll(":scope > li").forEach((x) => seen.observe(x));
    return () => seen.disconnect();
  }, []);
  const PLACE = annualPremium(12_000_000, rates.property), PUBLIC = annualPremium(100_000_000, rates.liability), VAN = annualPremium(4_000_000, rates.auto), SHOP = PLACE + PUBLIC;
  const first = proRata(VAN, 245, 365), moved = proRata(VAN, 245 + early, 365), extra = moved - first;
  const used = proRata(PLACE, 300, 365) + proRata(PUBLIC, 300, 365) + proRata(VAN, 180 + early, 365), back = SHOP + moved - used;
  const billed = [SHOP, SHOP + first, SHOP + moved, SHOP + moved, used][at], to = at === 4 ? 300 : 365, from = at >= 2 ? 120 - early : 120;
  const bands: Band[] = [{ key: "p", tone: "property", label: "The shop", annual: PLACE, from: 0, to, until: 365 }, { key: "l", tone: "liability", label: "The public", annual: PUBLIC, from: 0, to, until: 365 }];
  if (at >= 1) bands.push({ key: "v", tone: "auto", label: "The van", annual: VAN, from, to, until: 365 });
  const why = ["Paid on day 1.", `${money(first)} added for the van's 245 days.`, `${money(extra)} added for ${early} more ${early === 1 ? "day" : "days"}.`, "A claim doesn't change the price.", `${money(back)} came back. They paid for what they used.`][at];
  const Step = ({ i, title, children, photo }: { i: number; title: string; children: React.ReactNode; photo?: React.ReactNode }) => <li data-i={i} className={i === at ? "now" : ""}><p className="dayno">Day {DAYS[i]}</p><h3>{title}</h3>{children}{photo}</li>;
  return (
    <div className="year2">
      <div className="pin"><div className="pinned">
        <div className="pinhead"><div><small>Day {DAYS[at]}. Paid for the year</small><b className="figure" data-billed={billed}><Count value={billed} show={money} /></b></div><p>{why}</p></div>
        <PolicyLine bands={bands} span={365} today={DAYS[at] - 1 || undefined} max={SHOP + VAN * 1.15} label={`The flower shop's year on day ${DAYS[at]}. ${why}`} />
        <div className="ends"><span>Day 1</span><span>Day 365</span></div>
      </div></div>
      <ol ref={list}>
        {Step({ i: 0, title: "The shop is covered", photo: <Photo name="bouquet" w={1000} h={680} />, children: <p>Four questions, one price: {usd(SHOP)} for the year. The certificate is ready as soon as the payment goes through.</p> })}
        {Step({ i: 1, title: "They buy a van", photo: <Photo name="van" w={1000} h={680} />, children: <p>Cover starts that day. They pay for the 245 days left, at {daily(VAN)} a day. The first bill stays as it was.</p> })}
        {Step({ i: 2, title: "The van really came earlier", children: <><p>Nobody starts again. Move the date and the difference goes on its own line. Try it.</p>
          <div className="slip"><label className="knob"><span>Van cover began<b>{early === 0 ? "on day 121" : `${early} ${early === 1 ? "day" : "days"} earlier`}</b></span><Range min={0} max={30} value={early} onChange={(e) => setEarly(Number(e.target.value))} /></label>
            <dl className="lines"><div><dt>First bill, kept as it was</dt><dd>{money(first)}</dd></div><div><dt>{early} {early === 1 ? "day" : "days"} at {daily(VAN)}</dt><dd data-extra={extra}>+{money(extra)}</dd></div></dl></div></> })}
        {Step({ i: 3, title: "A pipe bursts", children: <><p>They report it, watch it move, and see what we'd pay and why. Paying claims isn't built in this demo.</p><ClaimSteps /></> })}
        {Step({ i: 4, title: "The shop closes", photo: <Photo name="closing" w={1000} h={680} />, children: <p>They cancel with one form. {money(back)} comes back for the 65 days they didn't use, with no fee.</p> })}
      </ol>
    </div>
  );
}
