"use client";
import { useEffect, useRef } from "react";

/** A statement whose words darken as it scrolls up the page. Readable throughout: it starts at the soft text colour, and only when motion is allowed. */
export function Lit({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current!, words = [...el.children] as HTMLElement[]; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0; const draw = () => { id = 0; const r = el.getBoundingClientRect(), p = (innerHeight * .86 - r.top) / (innerHeight * .5); words.forEach((w, i) => w.classList.toggle("dim", i / words.length > p)); };
    const ask = () => { id ||= requestAnimationFrame(draw); }; draw(); addEventListener("scroll", ask, { passive: true }); return () => { removeEventListener("scroll", ask); cancelAnimationFrame(id); };
  }, []);
  return <p className="lit" ref={ref}>{children.split(" ").map((w, i) => <span key={i}>{w} </span>)}</p>;
}
