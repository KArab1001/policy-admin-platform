"use client";
import { useEffect, useRef, useState } from "react";

/** One cut: the Pexels video, where to start in it, how long to show it (seconds), and the zoom it moves between, around a point in the frame. */
type Shot = { id: number; from: number; len: number; zoom: [number, number]; at: [number, number] };
/** Action first, then a pull-out to the pose, which freezes. `focus` is the part of the wide frame to keep in view. */
const FILMS: Record<string, { focus: number; hole?: [number, number]; shots: Shot[] }> = {
  "Contractor": { focus: 0.5, hole: [0.175, 0.3], shots: [
    { id: 27981581, from: 1, len: 1.5, zoom: [1.5, 1.35], at: [0.5, 0.5] },
    { id: 27981577, from: 0.5, len: 0.8, zoom: [1.7, 1.3], at: [0.5, 0.55] },
    { id: 8487988, from: 0, len: 2.1, zoom: [2.6, 1], at: [0.27, 0.42] }] },
  "Restaurant": { focus: 0.52, shots: [
    { id: 7818021, from: 1, len: 1.6, zoom: [1.4, 1.2], at: [0.5, 0.5] },
    { id: 6604987, from: 0.5, len: 2.1, zoom: [1.9, 1], at: [0.5, 0.55] }] },
  "Retail shop": { focus: 0.45, shots: [
    { id: 5399934, from: 0.5, len: 1.6, zoom: [1.6, 1.3], at: [0.35, 0.75] },
    { id: 5404713, from: 0.5, len: 2.1, zoom: [1.9, 1], at: [0.4, 0.5] }] },
  "Professional office": { focus: 0.4, shots: [
    { id: 9057499, from: 0.5, len: 1.6, zoom: [1.4, 1.2], at: [0.4, 0.5] },
    { id: 9057502, from: 1, len: 2.6, zoom: [1.8, 1], at: [0.35, 0.45] }] },
  "Delivery company": { focus: 0.4, shots: [
    { id: 7362617, from: 0.5, len: 1.6, zoom: [1.6, 1.3], at: [0.35, 0.65] },
    { id: 7362627, from: 0.5, len: 2.1, zoom: [1.9, 1], at: [0.35, 0.45] }] },
};
// Pexels puts the frame rate in the file name, so the browser tries each until one loads.
const RATES = [25, 30, 24, 50, 60];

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
        try { await list[i].play(); } catch { return; }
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
          <div key={s.id} className={i === shot ? "take on" : "take"} style={{ transformOrigin: `${s.at[0] * 100}% ${s.at[1] * 100}%`, ["--a" as string]: s.zoom[0], ["--b" as string]: s.zoom[1], ["--t" as string]: `${s.len}s` }}>
            <video ref={(v) => { videos.current[i] = v; }} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1}>{RATES.map((r) => <source key={r} type="video/mp4" src={`https://videos.pexels.com/video-files/${s.id}/${s.id}-hd_1920_1080_${r}fps.mp4`} />)}</video>
            {film.hole && i === film.shots.length - 1 && <i className="hole" style={{ left: `${film.hole[0] * 100}%`, top: `${film.hole[1] * 100}%` }} />}
          </div>))}
      </div>
      {frozen && <><i className="flash" /><button type="button" className="again" onClick={again}>Replay</button></>}
    </div>
  );
}
