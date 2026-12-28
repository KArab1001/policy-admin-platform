import type { CoverKey } from "@/lib/quote";

/** Free to use under the Pexels License (pexels.com/license). Pexels sizes and serves them; the number is the photo's page there.
 *  The last two values say which part of the photo to keep when it's cropped. */
const PHOTOS = {
  "Contractor": [8487400, "A builder in a yellow hard hat holding a drill", "72% 30%"],
  "Restaurant": [33618534, "A chef in a rainbow headscarf making pasta", "38% 40%"],
  "Retail shop": [6720592, "A florist with purple braids smiling at a customer", "82% 30%"],
  "Professional office": [7495113, "Three people talking in a bright office", "45% 60%"],
  "Delivery company": [7843973, "A courier loading parcels into a van", "38% 35%"],
  property: [18813744, "A shopfront hung with coloured scarves", "32% 50%"],
  auto: [6699409, "A courier handing over boxes beside a van", "78% 30%"],
  workers: [8487405, "Two builders giving a thumbs up", "72% 25%"],
  liability: [6605251, "A chef handing pizza boxes to customers", "40% 30%"],
  cyber: [8483561, "Three people looking at a laptop", "62% 45%"],
  vendor: [37803610, "A fruit seller at his stall", "60% 35%"],
} as const;
export type PhotoName = keyof typeof PHOTOS;
export const photoFor = (trade?: string): PhotoName => (trade && trade in PHOTOS ? (trade as PhotoName) : "vendor");

export function Photo({ name, w = 1400, h = 933, decorative, className = "" }: { name: PhotoName | CoverKey; w?: number; h?: number; decorative?: boolean; className?: string }) {
  const [id, alt, at] = PHOTOS[name];
  return <img className={`photo ${className}`} src={`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`} width={w} height={h} alt={decorative ? "" : alt} style={{ objectPosition: at }} />;
}
