"use client";
import { useEffect, useRef, useState } from "react";
import { useMoving } from "./motion";

type Page = { name: string; say: string; sheet: React.ReactNode };
/** Pages of the policy file. Choosing one brings it to the front and tucks the last one behind it. They turn by themselves until someone chooses. */
export function Sheets({ pages }: { pages: Page[] }) {
  const [at, setAt] = useState(0), [from, setFrom] = useState(-1), [held, setHeld] = useState(false), [seen, setSeen] = useState(false), on = useMoving(), box = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null);
  const turn = (i: number) => { if (i !== at) { setFrom(at); setAt(i); } };
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .4 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  const auto = on && seen && !held;
  useEffect(() => { if (!auto) return; const t = setTimeout(() => { setFrom(at); setAt((at + 1) % pages.length); }, 5000); return () => clearTimeout(t); }, [auto, at, pages.length]);
  const key = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    e.preventDefault(); setHeld(true); const n = (at + d + pages.length) % pages.length; turn(n); (tabs.current!.children[n] as HTMLElement).focus();
  };
  const behind = from >= 0 ? from : 1;
  return <div className="file" ref={box}>
    <div className="filetabs" role="tablist" aria-label="Policy file" aria-orientation="vertical" ref={tabs} onKeyDown={key}>{pages.map((p, i) => <button key={p.name} type="button" role="tab" id={`tab-${i}`} aria-selected={i === at} aria-controls="sheet" tabIndex={i === at ? 0 : -1} className={i === at && auto ? "run" : ""} onClick={() => { setHeld(true); turn(i); }}><b>{p.name}</b><span>{p.say}</span></button>)}</div>
    <div className="desk2" id="sheet" role="tabpanel" aria-labelledby={`tab-${at}`}>{pages.map((p, i) => <article key={p.name} inert={i !== at} className={`sheet2 ${i === at ? "front" : i === behind ? "back" : "away"} ${from < 0 ? "" : "turn"}`}>{p.sheet}</article>)}</div></div>;
}
