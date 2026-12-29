"use client";
import { useEffect, useRef, useState } from "react";
/** Phone photos are several megabytes, so each is redrawn smaller before it's sent. That also drops the location saved inside it. */
async function shrink(f: File): Promise<File> {
  const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  for (const q of [.8, .6, .4]) { const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q)); if (b && b.size < 950_000) return new File([b], "photo.jpg", { type: "image/jpeg" }); }
  throw new Error("too big");
}
export function PhotoField({ max, label = "Photos (optional)", required }: { max: number; label?: string; required?: boolean }) {
  const box = useRef<HTMLInputElement>(null), [seen, setSeen] = useState<string[]>([]), [say, setSay] = useState("");
  useEffect(() => () => seen.forEach((u) => URL.revokeObjectURL(u)), [seen]);
  const pick = async () => {
    const el = box.current!, files = [...(el.files ?? [])]; setSay(""); el.setCustomValidity("");
    if (!files.length) return setSeen([]);
    if (files.length > max) { el.value = ""; setSeen([]); return setSay(`Select up to ${max}.`); }
    el.setCustomValidity("Photos are still being prepared.");
    try {
      const small = await Promise.all(files.map(shrink)), t = new DataTransfer();
      small.forEach((f) => t.items.add(f)); el.files = t.files; setSeen(small.map((f) => URL.createObjectURL(f)));
    } catch { el.value = ""; setSeen([]); setSay("That file couldn't be read. Use a JPEG, PNG or WebP photo."); }
    el.setCustomValidity("");
  };
  return <div className="photofield"><label>{label}<span className="drop"><span aria-hidden="true"><b>Choose photos</b> or drop them here</span><input ref={box} type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple={max > 1} required={required} onChange={pick} /></span><small>Up to {max}. JPEG, PNG or WebP.</small></label>
    <p role="alert" className={say ? "bad" : "sr"}>{say}</p>{seen.length > 0 && <ul className="photos">{seen.map((u, i) => <li key={u}><img src={u} alt={`Selected photo ${i + 1}`} /></li>)}</ul>}</div>;
}
