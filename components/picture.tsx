/** Original studio pictures, modelled and rendered for this project by scripts/studio.py. */
const PICTURES = {
  street: [2400, 1000, "A small shop, an office and a workshop side by side, with an orange delivery van parked outside"],
  shopdoor: [1100, 1240, ""], shop: [1240, 600, ""], van: [1240, 600, ""], work: [900, 540, ""], wet: [900, 540, ""], cyber: [900, 540, ""],
} as const;

export function Picture({ name }: { name: keyof typeof PICTURES }) {
  const [w, h, alt] = PICTURES[name];
  return <img className="picture" src={`/studio/${name}.webp`} width={w} height={h} alt={alt} decoding="async" />;
}
