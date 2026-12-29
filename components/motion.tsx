"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** One switch for everything that moves on the public pages. Off until the page has loaded, and off for people who ask their device for less motion. */
let moving: boolean | null = null; const heard = new Set<() => void>();
const now = () => (moving ??= !matchMedia("(prefers-reduced-motion: reduce)").matches);
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const useMoving = () => useSyncExternalStore(listen, now, () => false);
function useInView<T extends Element>(share: number) {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting && e.intersectionRatio >= share), { threshold: [0, share] }); o.observe(ref.current!); return () => o.disconnect(); }, [share]);
  return [ref, seen] as const;
}

export function MotionButton() {
  const on = useMoving();
  return <button type="button" className="motion" onClick={() => { moving = !now(); heard.forEach((f) => f()); }}>{on ? "Pause" : "Play"}</button>;
}

/** A still picture that swaps to its moving version while it is on screen. Both start on the same frame. */
export function Loop({ still, loop, ...img }: { still: string; loop: string } & React.ImgHTMLAttributes<HTMLImageElement>) {
  const [ref, seen] = useInView<HTMLImageElement>(0.25), on = useMoving(), play = seen && on, [ready, setReady] = useState(false);
  useEffect(() => { if (!play || ready) return; let gone = false; const i = new Image(); i.src = loop; i.decode().then(() => { if (!gone) setReady(true); }, () => {}); return () => { gone = true; }; }, [play, ready, loop]);
  return <img ref={ref} {...img} src={play && ready ? loop : still} alt="" />;
}

/** A silent clip over its still. `once` plays a single time and holds its last frame, which is the still. */
export function Clip({ name, w, h, once }: { name: string; w: number; h: number; once?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.4), video = useRef<HTMLVideoElement>(null), on = useMoving(), [shown, setShown] = useState(false);
  useEffect(() => {
    const v = video.current!;
    if (seen && on) { if (!v.ended) v.play().catch(() => {}); } else v.pause();
  }, [seen, on]);
  return <div ref={ref} className="clip" aria-hidden="true"><img src={`/film/${name}.webp`} width={w} height={h} alt="" loading="lazy" />
    <video ref={video} className={shown ? "on" : ""} src={`/film/${name}.mp4`} width={w} height={h} muted playsInline loop={!once} preload="none" disablePictureInPicture tabIndex={-1} onPlaying={() => setShown(true)} /></div>;
}
