"use client";
import { useEffect, useState } from "react";
const IDS = [27981581, 27981577, 8487988, 7818021, 6604987, 5399934, 5404713, 9057499, 9057502, 7362617, 7362627];
/** Temporary: which clip files load, and how long they run. */
export default function Page() {
  const [out, setOut] = useState<string[]>([]);
  useEffect(() => { (async () => {
    setOut([`less motion: ${matchMedia("(prefers-reduced-motion: reduce)").matches}, h264: ${document.createElement("video").canPlayType('video/mp4; codecs="avc1.640028"')}`]);
    const test = (u: string) => new Promise<string>((ok) => { const v = document.createElement("video"); v.muted = true; v.preload = "metadata"; const end = (r: string) => { v.removeAttribute("src"); ok(r); }; v.onloadedmetadata = () => end(`${v.duration.toFixed(1)}s ${v.videoWidth}x${v.videoHeight}`); v.onerror = () => end(""); setTimeout(() => end(""), 6000); v.src = u; });
    await Promise.all(IDS.map(async (id) => { const hits: string[] = [];
      for (const size of ["hd_1920_1080", "hd_1280_720", "uhd_2560_1440", "uhd_3840_2160"]) for (const r of [25, 30, 24, 50, 60]) { const x = await test(`https://videos.pexels.com/video-files/${id}/${id}-${size}_${r}fps.mp4`); if (x) { hits.push(`${size}_${r} ${x}`); break; } }
      setOut((o) => [...o, `${id}: ${hits.join(" | ") || "none"}`]); }));
    setOut((o) => [...o, "done"]);
  })(); }, []);
  return <pre>{out.join("\n")}</pre>;
}
