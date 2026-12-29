import type { CoverKey } from "@/lib/quote";

/** Cut-out pictures of the things each page is about, rendered from our own 3D models. Decorative: the words beside them say the same thing. */
export type ArtName = CoverKey | "broker" | "claim" | "desk";
const SIZE: Record<ArtName, [number, number]> = { desk: [1440, 608], broker: [960, 720], claim: [960, 720], property: [960, 672], liability: [960, 672], auto: [960, 672], workers: [960, 672], cyber: [960, 672] };
export function Art({ name, className = "" }: { name: ArtName; className?: string }) {
  const [w, h] = SIZE[name];
  return <img className={`art ${name === "desk" ? "desk " : ""}${className}`.trim()} src={`/art/${name}.webp`} width={w} height={h} alt="" loading={name === "desk" ? "eager" : "lazy"} decoding="async" />;
}
