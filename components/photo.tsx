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
  bouquet: [6720594, "A florist wrapping roses for a customer", "60% 40%"],
  flowers: [6720596, "A florist holding out a bunch of roses", "70% 30%"],
  van: [6699418, "Someone loading boxes into a white van", "45% 50%"],
  phone: [6699410, "A courier on the phone beside a van", "50% 25%"],
  pizza: [6605253, "A smiling chef carrying pizza boxes", "45% 30%"],
  desk: [7495119, "A smiling office worker in a pink shirt", "30% 35%"],
  team: [7495109, "Two colleagues laughing on an office sofa", "50% 40%"],
  studio: [8483567, "Three people planning around a table of fabric", "50% 40%"],
  keys: [7843979, "Someone signing a form on a clipboard", "50% 40%"],
  handshake: [6699411, "A courier lifting a parcel out of a van", "50% 35%"],
  crew: [8487399, "Two builders in hard hats and orange vests", "50% 30%"],
  driver: [7843964, "A driver at the wheel of a van", "50% 40%"],
  closing: [6720583, "A florist showing a customer the last of the flowers", "70% 50%"],
  oven: [6605245, "Friends sharing a pizza at a cafe table", "50% 40%"],
  counter: [6605242, "A chef chatting with customers at the counter", "30% 40%"],
  cook: [33618536, "A cook in a rainbow headscarf holding up fresh pasta", "45% 30%"],
  diners: [6605252, "Customers sharing a pizza at a small table", "50% 40%"],
  pair: [8487391, "Two builders in hard hats, arms folded", "50% 30%"],
  plans: [8487398, "Two builders checking their notes on site", "50% 30%"],
  roof: [8487394, "A builder on the phone, looking out from a roof", "50% 40%"],
  vendor: [37803610, "A fruit seller at his stall", "60% 35%"],
} as const;
export type PhotoName = keyof typeof PHOTOS;
export const photoFor = (trade?: string): PhotoName => (trade && trade in PHOTOS ? (trade as PhotoName) : "vendor");

export function Photo({ name, w = 1400, h = 933, decorative, className = "" }: { name: PhotoName | CoverKey; w?: number; h?: number; decorative?: boolean; className?: string }) {
  const [id, alt, at] = PHOTOS[name];
  return <img className={`photo ${className}`} src={`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`} width={w} height={h} alt={decorative ? "" : alt} style={{ objectPosition: at }} />;
}
