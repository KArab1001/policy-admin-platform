import type { CoverKey } from "@/lib/quote";
import { Loop } from "./motion";

/** Cut-out pictures of the things each page is about, rendered from our own 3D models. Decorative: the words beside them say the same thing. */
export type ArtName = CoverKey | "broker" | "claim" | "desk";
const SIZE: Record<ArtName, [number, number]> = { desk: [1440, 608], broker: [960, 720], claim: [960, 720], property: [960, 672], liability: [960, 672], auto: [960, 672], workers: [960, 672], cyber: [960, 672] };
/** These also have a short loop, `<name>-loop.webp`, of one small movement. */
const LOOPS: ArtName[] = ["desk", "auto", "workers", "cyber", "broker", "claim"];
export function Art({ name, className = "" }: { name: ArtName; className?: string }) {
  const [w, h] = SIZE[name];
  const img = { className: `art ${name === "desk" ? "desk " : ""}${className}`.trim(), width: w, height: h, loading: name === "desk" ? "eager" : "lazy" } as const, still = `/art/${name}.webp`;
  return LOOPS.includes(name) ? <Loop {...img} still={still} loop={`/art/${name}-loop.webp`} /> : <img {...img} src={still} alt="" />;
}
