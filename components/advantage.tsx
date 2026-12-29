"use client";
import { useEffect, useRef, useState } from "react";
import { useMoving } from "./motion";

/** A film that plays while it is on screen, over its first frame. */
export function Backdrop({ name }: { name: string }) {
  const v = useRef<HTMLVideoElement>(null), on = useMoving(), [seen, setSeen] = useState(false), [shown, setShown] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "10%" }); o.observe(v.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (seen && on) v.current!.play().catch(() => {}); else v.current!.pause(); }, [seen, on]);
  return <div className="backdrop" aria-hidden="true"><img src={`/film/${name}.webp`} width={1600} height={900} alt="" loading="lazy" /><video ref={v} className={shown ? "on" : ""} src={`/film/${name}.mp4`} muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} onPlaying={() => setShown(true)} /></div>;
}

const RECORD = [["Coverage added", "Commercial auto, Cargo van", "Broker"], ["Certificate issued", "Alder Property Management", "Customer"], ["Limit changed", "General liability, $2,000,000", "Broker"], ["Payment received", "Balance cleared", "Stripe"]];
function Days() {
  const [day, setDay] = useState(146);
  return <><div className="term" aria-hidden="true"><span style={{ width: `${(day / 365) * 100}%` }} /></div>
    <label>Cancellation day<input type="range" min={1} max={364} value={day} onChange={(e) => setDay(Number(e.target.value))} aria-valuetext={`Day ${day}`} /></label>
    <dl><div><dt>Days earned</dt><dd>{day}</dd></div><div><dt>Days refunded</dt><dd>{365 - day}</dd></div><div><dt>Cancellation fee</dt><dd>None</dd></div></dl></>;
}
const PARTS: { name: string; say: string; show: React.ReactNode }[] = [
  { name: "Rated by the day", say: "Every charge and refund is the annual premium for the exact days in force.", show: <Days /> },
  { name: "Live certificates", say: "A holder checks coverage from a link. It shows the policy as it stands today, not the day it was issued.", show: <div className="check"><p>Certificate holder<b>Alder Property Management</b></p><p>General liability<b>$2,000,000 per occurrence</b></p><p>Policy status<b className="live">Active today</b></p></div> },
  { name: "One record", say: "Customers, brokers and staff read the same history. Entries can’t be edited or deleted.", show: <ol className="log">{RECORD.map(([a, b, c]) => <li key={a}><b>{a}</b><span>{b}</span><small>{c}</small></li>)}</ol> },
  { name: "Bring your own AI", say: "Connect an assistant to read the policy and draft a claim. Nothing is filed until the customer sends it.", show: <div className="chat"><p>Is the new van covered?</p><p>Yes. The cargo van is scheduled under commercial auto.</p><p>Draft a claim for the bumper.</p><p>Drafted. Review and send it from Claims.</p></div> },
];
export function Advantage() {
  const [at, setAt] = useState(0);
  return <div className="edge"><ul>{PARTS.map((p, i) => <li key={p.name} className={i === at ? "on" : ""}><button type="button" aria-expanded={i === at} aria-controls="proof" onClick={() => setAt(i)}>{p.name}</button><div><p>{p.say}</p></div></li>)}</ul><div className="proof" id="proof" key={at}><small>Sample</small>{PARTS[at].show}</div></div>;
}
