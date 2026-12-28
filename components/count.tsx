"use client";
import { useEffect, useRef, useState } from "react";

/** Rolls from the last amount to the new one, so a change is easy to notice. Screen readers only hear the final amount. */
export function Count({ value, show }: { value: number; show: (n: number) => string }) {
  const [now, setNow] = useState(value), last = useRef(value);
  useEffect(() => {
    const from = last.current, t0 = performance.now();
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) { last.current = value; setNow(value); return; }
    let id = 0;
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / 380), n = Math.round(from + (value - from) * (1 - (1 - p) ** 3)); last.current = n; setNow(n); if (p < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <><span aria-hidden="true">{show(now)}</span><span className="sr" aria-live="polite">{show(value)}</span></>;
}
