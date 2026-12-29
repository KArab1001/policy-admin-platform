import { query, tx, type Q } from "./db.ts";
import { event, id, must, now } from "./services.ts";

/** Photos are shrunk in the browser first, so these limits are only reached by a file that skipped that. */
export const MAX_PHOTOS = 4;
export const MAX_BYTES = 1_000_000;
export type Photo = { type: string; data: string };
/** The kind of picture, read from the file itself. Its name and claimed type prove nothing. */
export function kindOf(b: Uint8Array): string | null {
  const at = (i: number, ...x: number[]) => x.every((n, k) => b[i + k] === n);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}
export async function readPhotos(files: unknown[]): Promise<Photo[]> {
  const real = files.filter((f): f is File => f instanceof File && f.size > 0);
  must(real.length <= MAX_PHOTOS, `A claim can have up to ${MAX_PHOTOS} photos.`);
  return Promise.all(real.map(async (f) => {
    must(f.size <= MAX_BYTES, "Each photo must be under 1 MB.");
    const b = new Uint8Array(await f.arrayBuffer()), type = kindOf(b);
    must(type, "Photos must be JPEG, PNG or WebP.");
    return { type, data: Buffer.from(b).toString("base64") };
  }));
}
export async function savePhotos(q: Q, claimId: string, photos: Photo[]) {
  for (const p of photos) await q("insert into claim_photos (id,claim_id,type,data,created_at) values ($1,$2,$3,$4,$5)", [id("pho"), claimId, p.type, p.data, now()]);
}
/** More photos for a claim that hasn't been decided. */
export async function addPhotos(customerId: string, claimId: string, photos: Photo[]) {
  must(photos.length, "Select a photo.");
  await tx(async (q) => {
    const [k] = await q("select k.* from claims k join policies p on p.id=k.policy_id where k.id=$1 and p.customer_id=$2 for update of k", [claimId, customerId]);
    must(k, "That claim no longer exists.");
    must(["New", "Reviewing"].includes(k.status), "This claim has been decided, so photos can't be added.");
    const had = (await q("select 1 from claim_photos where claim_id=$1", [claimId])).length;
    must(had + photos.length <= MAX_PHOTOS, `A claim can have up to ${MAX_PHOTOS} photos. This one has ${had}.`);
    await savePhotos(q, claimId, photos);
    await event(q, k.policy_id, "Claim photos added", `${k.number}: ${photos.length}.`, "Customer");
  });
}
/** One photo with whose claim it belongs to, so the caller can check who is asking. */
export const getPhoto = async (photoId: string) => (await query("select f.type, f.data, c.id as customer_id, c.broker_id, c.agent_id from claim_photos f join claims k on k.id=f.claim_id join policies p on p.id=k.policy_id join customers c on c.id=p.customer_id where f.id=$1", [photoId]))[0] ?? null;
