"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMoving } from "./motion";

const STAGES = [
  { name: "Opening", adds: ["Commercial property", "General liability"], say: "Contents, stock and third-party injury. Leases and client contracts often ask for both.", need: "property,liability" },
  { name: "Hiring", adds: ["Workers’ compensation"], say: "Rated on payroll. Most states require it from the first employee.", need: "property,liability,workers" },
  { name: "Delivering", adds: ["Commercial auto"], say: "Each vehicle is scheduled at its own value and can be added on any day.", need: "property,liability,workers,auto" },
  { name: "Scaling", adds: ["Cyber"], say: "Breach response and data recovery, with limits up to $1,000,000 per claim.", need: "property,liability,workers,auto,cyber" },
];
const LAST = STAGES.length - 1;
/** How high the camera is in the film, in kilometres, at each point from 0 to 1. */
const height = (p: number) => 5 * 66 ** (p ** 1.15);

/** The rocket climbs as the page scrolls, and each height is a stage of the business. When motion is off the section doesn't pin, and the tabs switch between stills. */
export function Climb() {
  const box = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), dial = useRef<HTMLElement>(null), bar = useRef<HTMLElement>(null), on = useMoving(), [stage, setStage] = useState(0), [ready, setReady] = useState(false);
  // The server can't know the motion setting, so it sends the tall version and the page keeps its height when it loads.
  const known = useSyncExternalStore(() => () => {}, () => true, () => false);
  useEffect(() => {
    if (!on) return;
    const el = box.current!, v = video.current!; let at = -1, id = 0, near = false;
    const step = () => {
      const r = el.getBoundingClientRect(), to = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      at = at < 0 ? to : Math.abs(to - at) < .0005 ? to : at + (to - at) * .16;
      if (v.readyState > 1 && !v.seeking && Math.abs(v.currentTime - at * (v.duration - .05)) > .015) v.currentTime = at * (v.duration - .05);
      if (dial.current) dial.current.textContent = Math.round(height(at)).toLocaleString("en-US");
      if (bar.current) bar.current.style.transform = `scaleY(${at})`;
      setStage(Math.min(LAST, Math.floor(to * STAGES.length)));
      if (near) id = requestAnimationFrame(step);
    };
    const o = new IntersectionObserver(([e]) => { cancelAnimationFrame(id); near = e.isIntersecting; if (near) { if (v.preload !== "auto") { v.preload = "auto"; v.load(); } id = requestAnimationFrame(step); } }, { rootMargin: "60%" });
    o.observe(el); return () => { o.disconnect(); near = false; cancelAnimationFrame(id); };
  }, [on]);
  const go = (i: number) => {
    if (!on) return setStage(i);
    const el = box.current!; scrollTo({ top: el.getBoundingClientRect().top + scrollY + ((i + .5) / STAGES.length) * (el.offsetHeight - innerHeight), behavior: "smooth" });
  };
  const s = STAGES[stage];
  return <section ref={box} className={`climb ${on || !known ? "" : "flat"}`} aria-labelledby="climb"><div className="pin">
    {STAGES.map((x, i) => <img key={x.name} className={i === stage ? "on" : ""} src={`/film/climb-${i}.webp`} width={1600} height={900} alt="" loading="lazy" />)}
    <video ref={video} className={ready && on ? "on" : ""} src="/film/climb.mp4" aria-hidden="true" muted playsInline preload="none" disablePictureInPicture tabIndex={-1} onLoadedData={() => setReady(true)} onError={() => setReady(false)} />
    <div className="deck"><h2 id="climb">Coverage for every stage</h2>
      <div className="rungs"><i ref={bar} aria-hidden="true" />{STAGES.map((x, i) => <button key={x.name} type="button" aria-pressed={i === stage} className={i <= stage ? "past" : ""} onClick={() => go(i)}>{x.name}</button>)}</div>
      <div className="stagecard" key={s.name}><ul>{STAGES.slice(0, stage + 1).flatMap((x, i) => x.adds.map((a) => <li key={a} className={i === stage ? "new" : ""}>{a}</li>))}</ul><p>{s.say}</p><Link className="btn" href={`/get-started?need=${s.need}`}>Quote</Link></div></div>
    <p className="dial" aria-hidden="true">Altitude<b><b ref={dial}>{Math.round(height(on ? 0 : stage / LAST))}</b> km</b></p></div></section>;
}
