"use client";
import { useEffect, useRef, useState } from "react";
import { useMoving } from "./motion";

/** The homepage opening: a framed film with the headline printed over its edges. A rocket leaves Earth, comes close and stops, and the word painted on it completes the headline.
 *  It ends on a still when the clip can't play, is paused, or the device asks for less motion. */
export function Launch({ children }: { children: React.ReactNode }) {
  const video = useRef<HTMLVideoElement>(null), on = useMoving(), [state, setState] = useState<"wait" | "fly" | "land" | "still">("wait");
  useEffect(() => {
    const v = video.current!;
    if (v.ended) return;
    if (!on) { setState("still"); return; }
    if (!v.src) v.src = "/film/launch.mp4";
    if (v.currentTime === 0) setState("wait");
    v.play().catch((e) => { if (e.name !== "AbortError") setState("still"); });
    // A slow connection still gets the finished headline.
    const late = setTimeout(() => { if (v.currentTime === 0) { v.pause(); setState("still"); } }, 5000);
    return () => { clearTimeout(late); v.pause(); };
  }, [on]);
  const first = state === "still" ? "" : "-first";
  return <section className={`launch ${state}`}><div className="print"><div className="sky">
    <picture aria-hidden="true">
      <source media="(prefers-reduced-motion: reduce)" srcSet="/film/launch.webp" /><img src={`/film/launch${first}.webp`} width={1920} height={960} alt="" fetchPriority="high" /></picture>
    <video ref={video} aria-hidden="true" muted playsInline preload="none" disablePictureInPicture tabIndex={-1} onPlaying={() => setState("fly")} onEnded={() => setState("land")} onError={() => setState("still")}
      onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 3.5) setState((s) => (s === "fly" ? "land" : s)); }} /></div>
    <h1><span>Commercial</span> <span className="painted">insurance</span> <span>for your business</span></h1><div className="acts">{children}</div></div></section>;
}
