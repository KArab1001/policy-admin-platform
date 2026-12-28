"use client";
import { useRef, useState } from "react";
export function Copy({ url, label = "Live link", button = "Copy link" }: { url: string; label?: string; button?: string }) {
  const [done, setDone] = useState(false), ref = useRef<HTMLInputElement>(null);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setDone(true); } catch { ref.current?.select(); } };
  return <div className="certfor"><label>{label}<input ref={ref} readOnly value={url} onFocus={(e) => e.target.select()} /></label><button type="button" className="btn line" onClick={copy}>{done ? "Copied" : button}</button></div>;
}
