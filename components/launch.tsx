"use client";
import { useEffect, useRef, useState } from "react";
import { useMoving } from "./motion";

const TALL = "(max-width: 640px)";

/** The homepage opening: a rocket writes "Commercial. for your business" in fire that sets white like the stars, loops, and stops in the middle with "insurance" on its side.
 *  The headline is in the pictures and the film, and in the page as text for screen readers and search. Phones get a square cut.
 *  It ends on a still when the clip can't play, is paused, or the device asks for less motion. */
export function Launch({ children }: { children: React.ReactNode }) {
  const video = useRef<HTMLVideoElement>(null), on = useMoving(), [state, setState] = useState<"wait" | "fly" | "land" | "still">("wait");
  useEffect(() => {
    const v = video.current!;
    if (v.ended) return;
    if (!on) { setState("still"); return; }
    if (!v.src) v.src = matchMedia(TALL).matches ? "/film/launch-tall.mp4" : "/film/launch.mp4";
    if (v.currentTime === 0) setState("wait");
    v.play().catch((e) => { if (e.name !== "AbortError") setState("still"); });
    // A slow connection still gets the finished headline.
    const late = setTimeout(() => { if (v.currentTime === 0) { v.pause(); setState("still"); } }, 5000);
    return () => { clearTimeout(late); v.pause(); };
  }, [on]);
  const first = state === "still" ? "" : "-first";
  return <section className={`launch ${state}`}><div className="print"><div className="sky">
    <picture aria-hidden="true">
      <source media={`(prefers-reduced-motion: reduce) and ${TALL}`} srcSet="/film/launch-tall.webp" /><source media="(prefers-reduced-motion: reduce)" srcSet="/film/launch.webp" />
      <source media={TALL} srcSet={`/film/launch-tall${first}.webp`} /><img src={`/film/launch${first}.webp`} width={1760} height={880} alt="" fetchPriority="high" /></picture>
    <video ref={video} aria-hidden="true" muted playsInline preload="none" disablePictureInPicture tabIndex={-1} onPlaying={() => setState("fly")} onEnded={() => setState("land")} onError={() => setState("still")} />
    <noscript><img src="/film/launch.webp" width={1760} height={880} alt="" /></noscript></div>
    <h1>Commercial insurance for your business</h1><div className="acts">{children}</div></div></section>;
}
