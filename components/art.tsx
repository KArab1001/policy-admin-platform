import type { CoverKey } from "@/lib/quote";

/** An object from our own 3D models floating in our own sky. Decorative: the words beside it say the same thing. Each coverage keeps the sky it has on the homepage. */
export type ArtName = CoverKey | "broker" | "claim";
const SKY: Record<ArtName, string> = { property: "c0", liability: "c1", auto: "c2", workers: "c3", cyber: "c4", broker: "dawn", claim: "morning" };
export const Art = ({ name }: { name: ArtName }) => <div className="aloft" style={{ backgroundImage: `url(/sky/${SKY[name]}.webp)` }}><img src={`/sky/${name}.webp`} width={760} height={760} alt="" loading="lazy" /></div>;
