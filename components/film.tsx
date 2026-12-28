"use client";
import { useEffect, useRef, useState } from "react";

/** One cut: the Pexels clip and its frame rate, where to start in it, how long to show it (seconds), the zoom it moves between, and the point it zooms around. */
type Shot = { id: number; fps: number; from: number; len: number; zoom: [number, number]; at: [number, number]; rate?: number };
/** Action first, then a pull-out to the pose, which freezes. `focus` is the part of the wide frame to keep in view. */
const FILMS: Record<string, { focus: number; hole?: [number, number]; shots: Shot[] }> = {
  "Contractor": { focus: 0.45, hole: [0.37, 0.27], shots: [
    { id: 8487351, fps: 30, from: 3, len: 1.8, zoom: [2.8, 2.5], at: [0.66, 0.66] },
    { id: 8487988, fps: 30, from: 0.3, len: 2.4, zoom: [2.6, 1], at: [0.28, 0.42], rate: 0.5 }] },
  "Restaurant": { focus: 0.45, shots: [
    { id: 7818021, fps: 24, from: 5.4, len: 1.8, zoom: [1.3, 1.1], at: [0.5, 0.5] },
    { id: 6604987, fps: 25, from: 0.5, len: 2.2, zoom: [2, 1], at: [0.45, 0.7] }] },
  "Retail shop": { focus: 0.45, shots: [
    { id: 5399934, fps: 25, from: 1, len: 1.6, zoom: [1.8, 1.5], at: [0.35, 0.75] },
    { id: 5404713, fps: 25, from: 1.4, len: 2.2, zoom: [2, 1], at: [0.5, 0.6] }] },
  "Professional office": { focus: 0.45, shots: [
    { id: 9057502, fps: 25, from: 1, len: 1.6, zoom: [1.5, 1.3], at: [0.4, 0.45] },
    { id: 9057502, fps: 25, from: 5, len: 2.2, zoom: [2, 1], at: [0.5, 0.45] }] },
  "Delivery company": { focus: 0.4, shots: [
    { id: 7362617, fps: 24, from: 0.3, len: 1.6, zoom: [2, 1.6], at: [0.3, 0.6] },
    { id: 7362627, fps: 24, from: 0.5, len: 2.2, zoom: [2, 1], at: [0.3, 0.45] }] },
};
const file = (s: Shot, size: string) => `https://videos.pexels.com/video-files/${s.id}/${s.id}-hd_${size}_${s.fps}fps.mp4`;

/** Plays once, under five seconds, with no sound, then holds the last frame. The photo underneath stays if the clips can't load or less motion is asked for. */
export function Film({ trade }: { trade: string }) {
  const film = FILMS[trade], videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [shot, setShot] = useState(-1), [frozen, setFrozen] = useState(false), [run, setRun] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false; const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (s: number) => new Promise<void>((ok) => timers.push(setTimeout(ok, s * 1000)));
    const ready = (v: HTMLVideoElement, s: Shot) => new Promise<void>((ok) => {
      const seek = () => { v.pause(); if (Math.abs(v.currentTime - s.from) < 0.05 && v.readyState >= 3) return ok(); v.addEventListener("seeked", () => ok(), { once: true }); v.currentTime = s.from; };
      if (v.readyState >= 2) seek(); else v.addEventListener("loadeddata", seek, { once: true });
    });
    (async () => {
      const list = videos.current.slice(0, film.shots.length) as HTMLVideoElement[];
      await Promise.all(list.map((v, i) => ready(v, film.shots[i])));
      for (let i = 0; i < list.length && !gone; i++) {
        try { list[i].playbackRate = film.shots[i].rate ?? 1; await list[i].play(); } catch { return; }
        if (gone) return;
        setShot(i); await wait(film.shots[i].len);
        list[i].pause();
      }
      if (!gone) setFrozen(true);
    })();
    return () => { gone = true; timers.forEach(clearTimeout); };
  }, [film, run]);
  const again = () => { setFrozen(false); setShot(-1); setRun(run + 1); };
  return (
    <div className={`film ${shot >= 0 ? "on" : ""} ${frozen ? "frozen" : ""}`} data-shot={shot}>
      <div className="wide" aria-hidden="true" style={{ left: `calc((100% - var(--w)) * ${film.focus})` }}>
        {film.shots.map((s, i) => (
          <div key={i} className={i === shot ? "take on" : "take"} style={{ transformOrigin: `${s.at[0] * 100}% ${s.at[1] * 100}%`, ["--a" as string]: s.zoom[0], ["--b" as string]: s.zoom[1], ["--t" as string]: `${s.len}s` }}>
            <video ref={(v) => { videos.current[i] = v; }} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1}><source media="(max-width: 700px)" type="video/mp4" src={file(s, "1280_720")} /><source type="video/mp4" src={file(s, "1920_1080")} /></video>
            {film.hole && i === film.shots.length - 1 && <i className="hole" style={{ left: `${film.hole[0] * 100}%`, top: `${film.hole[1] * 100}%` }} />}
          </div>))}
      </div>
      {frozen && <><i className="flash" /><button type="button" className="again" onClick={again}>Replay</button></>}
    </div>
  );
}
