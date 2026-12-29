"use client";
import { useEffect, useRef, useState } from "react";
import { MotionButton, useMoving } from "./motion";

/** How far along each stop is: the five questions, then the quote to review and buy. */
const STOPS = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], KEEP = "corgi-voyage", LIFE = 3.6, NOZZLE = 0.045;
type Puff = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; turn: number; spin: number; kind: number; hot: number };
const saved = () => { try { const n = sessionStorage.getItem(KEEP); return n === null ? null : Number(n); } catch { return null; } };
const save = (n: number | null) => { try { if (n === null) sessionStorage.removeItem(KEEP); else sessionStorage.setItem(KEEP, String(n)); } catch { /* private mode */ } };
const soft = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };

/** Cloud shapes and a glow, drawn once and stamped many times. */
function stamps() {
  const make = (draw: (c: CanvasRenderingContext2D) => void) => { const el = document.createElement("canvas"); el.width = el.height = 96; draw(el.getContext("2d")!); return el; };
  const blob = (c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.5, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, 96, 96); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clouds = [0, 1, 2, 3].map(() => make((c) => { for (let i = 0; i < 26; i++) { const t = rnd() * 6.283, d = Math.sqrt(rnd()) * 27; blob(c, 48 + Math.cos(t) * d, 48 + Math.sin(t) * d, 7 + rnd() * 9, "240,244,255", 0.2); } }));
  return { clouds, fire: make((c) => { blob(c, 48, 48, 48, "255,112,24", 0.9); blob(c, 48, 48, 26, "255,214,130", 1); }) };
}

/** The homepage rocket, crossing the top of the application. Each step moves it on, its steam sets white and fades, and it leaves the picture once the policy is paid for.
 *  `at` is the stop it is flying to. `leaving` is the page after payment: it only shows for someone who was on the journey. */
export function Voyage({ at = 0, leaving, children }: { at?: number; leaving?: boolean; children?: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), goal = useRef(at), from = useRef<number | null | undefined>(undefined), spot = useRef<number | null>(null), on = useMoving(), [gone, setGone] = useState(Boolean(leaving)), [shut, setShut] = useState(false);
  useEffect(() => { goal.current = at; if (from.current === undefined) from.current = saved(); if (!leaving) save(at); }, [at, leaving]);
  useEffect(() => { if (leaving && saved() !== null) setGone(false); }, [leaving]);
  useEffect(() => {
    if (gone) return;
    const el = canvas.current!, c = el.getContext("2d")!, art = stamps(), hull = new Image(), puffs: Puff[] = [];
    hull.src = "/film/voyage-rocket.webp";
    let W = 0, H = 0, lane = 0, mid = 0, L = 0, raf = 0, last = 0, t = 0, owed = 0, push = 0, over = false;
    const stop = () => (leaving ? 1.25 : STOPS[goal.current]), first = from.current ?? null;
    // It comes in from the left the first time, and from the last stop after a page change.
    let place = on ? (spot.current ?? (leaving ? STOPS[5] : first !== null && first < at ? STOPS[first] : first === at && at ? STOPS[at] : -0.25)) : stop(), speed = 0, y = 0, tilt = 0;
    const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: (i * 0.7548776) % 1, r: 0.4 + ((i * 0.5698402) % 1) ** 3 * 1.3, d: 0.25 + ((i * 0.41421) % 1) * 0.75 }));
    const fit = () => { const b = el.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; lane = Math.min(H, 104); mid = H - lane / 2; L = W < 700 ? 74 : 112; el.width = W * k; el.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); if (!on) draw(); };
    const drift = (at: number) => Math.sin(at * 1.15) * lane * 0.08 + Math.sin(at * 0.47 + 1.3) * lane * 0.055;
    const tailX = () => place * (W - L * 1.1);
    const move = (dt: number) => {
      t += dt;
      // A spring that eases in and out of each hop, with a little push whenever an answer changes.
      const pull = (stop() - place) * (leaving ? 2.2 : 5.5) - speed * (leaving ? 1.6 : 4.4);
      speed = Math.min(0.62, speed + pull * dt + push * dt); push *= Math.exp(-dt * 3); place += speed * dt; if (on) spot.current = place;
      const was = y, hop = Math.min(1, Math.abs(speed) * 3.2);
      y = drift(t) - Math.sin(place * 15) * hop * lane * 0.13;
      const ahead = 58 + Math.max(0, speed) * W;
      tilt += (Math.atan2((y - was) / dt, ahead * 1.15) - tilt) * Math.min(1, dt * 7);
      const nx = tailX(), ny = mid + y, wind = 64 + Math.max(0, speed) * 40;
      owed += dt * (46 + Math.abs(speed) * W * 0.22);
      for (; owed > 1; owed--) { const back = Math.random() * ahead * dt; puffs.push({ x: nx - 2 - back, y: ny + (Math.random() - 0.5) * L * 0.05, vx: -wind * (0.8 + Math.random() * 0.4), vy: (Math.random() - 0.5) * 9, age: 0, life: LIFE * (0.6 + Math.random() * 0.4), size: L * (0.05 + Math.random() * 0.045), turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.7, kind: puffs.length % 4, hot: 0.16 + hop * 0.2 + Math.random() * 0.1 }); }
      for (const p of puffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 0.25); p.vy *= Math.exp(-dt * 0.5); p.turn += p.spin * dt; }
      while (puffs.length && puffs[0].age > LIFE) puffs.shift();
      if (leaving && !over && place > 1.12 && t > 1) { over = true; save(null); setTimeout(() => setShut(true), 1300); setTimeout(() => setGone(true), 2100); }
    };
    const draw = () => {
      c.clearRect(0, 0, W, H);
      for (const s of stars) { const x = (((s.x * W - t * 9 * s.d - place * 90 * s.d) % W) + W) % W; c.globalAlpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * (1 + s.d) + s.x * 40)); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, s.y * H, s.r, 0, 6.283); c.fill(); }
      const nx = tailX(), ny = mid + y;
      for (const p of puffs) {
        const u = p.age / p.life; if (u >= 1) continue;
        const r = p.size * (1 + 2.3 * (1 - Math.exp(-p.age * 0.9))); c.save(); c.translate(p.x, p.y); c.rotate(p.turn);
        c.globalAlpha = soft(p.age / p.hot) * (1 - soft((u - 0.1) / 0.9)) * 0.5; c.drawImage(art.clouds[p.kind], -r, -r, r * 2, r * 2); c.restore();
      }
      c.globalCompositeOperation = "lighter";
      for (const p of puffs) { const f = 1 - p.age / (p.hot * 2.2); if (f <= 0) continue; const r = p.size * (1.5 + p.age * 4); c.globalAlpha = f * f * 0.34; c.drawImage(art.fire, p.x - r, p.y - r, r * 2, r * 2); }
      c.save(); c.translate(nx, ny); c.rotate(tilt);
      const burn = L * (0.2 + Math.min(0.42, Math.abs(speed) * 1.1) + 0.03 * Math.sin(t * 41) + 0.02 * Math.sin(t * 67)), high = L * 0.085;
      c.globalAlpha = 0.95; c.drawImage(art.fire, -burn, -high, burn * 1.35, high * 2); c.globalAlpha = 0.3; c.drawImage(art.fire, -L * 0.34, -L * 0.3, L * 0.6, L * 0.6);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      if (hull.complete && hull.naturalWidth) { const h = (L * hull.naturalHeight) / hull.naturalWidth; c.drawImage(hull, -L * NOZZLE, -h * 0.545, L, h); }
      c.restore(); c.globalAlpha = 1;
    };
    const tick = (now: number) => { const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (dt) { move(dt); draw(); } raf = requestAnimationFrame(tick); };
    const answered = () => { push = 0.5; };
    const size = new ResizeObserver(fit); size.observe(el); fit();
    let settle = 0;
    if (!on) { for (let i = 0; i < 90; i++) move(1 / 30); hull.onload = draw; draw(); if (leaving) settle = window.setTimeout(() => { save(null); setGone(true); }, 400); }
    else { raf = requestAnimationFrame(tick); document.addEventListener("change", answered); }
    return () => { cancelAnimationFrame(raf); clearTimeout(settle); size.disconnect(); document.removeEventListener("change", answered); };
    // The flight carries on between steps, so a new stop never restarts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, gone, leaving, on ? 0 : at]);
  if (gone) return null;
  return <div className={`voyage${children ? " tall" : ""}${shut ? " shut" : ""}`}>{children}<canvas ref={canvas} aria-hidden="true" />{!leaving && <MotionButton />}</div>;
}
