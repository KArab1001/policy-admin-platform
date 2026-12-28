"use client";
import { useRef, useState } from "react";
export function Copy({ url }: { url: string }) {
  const [done, setDone] = useState(false), ref = useRef<HTMLInputElement>(null);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setDone(true); } catch { ref.current?.select(); } };
  return <div className="certfor"><label>Live link<input ref={ref} readOnly value={url} onFocus={(e) => e.target.select()} /></label><button type="button" className="btn line" onClick={copy}>{done ? "Copied" : "Copy link"}</button></div>;
}
