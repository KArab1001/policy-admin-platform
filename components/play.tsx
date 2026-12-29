"use client";
import { useState } from "react";
import Link from "next/link";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS } from "@/lib/quote";
import { PAYS } from "./ask";
import { Photo } from "./photo";

/** Five photos side by side. The one you point at, tap or tab to opens up. */
export function Covers() {
  const [open, setOpen] = useState(0);
  return (
    <ul className="doors">{COVERS.map((k, i) => (
      <li key={k} className={i === open ? "open" : ""} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
        <Photo name={k} w={1100} h={900} decorative />
        <button type="button" aria-expanded={i === open} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}><span>{PRODUCTS[k].label}</span></button>
        <div className="note-card"><h3>{PRODUCTS[k].label}</h3><p>{PAYS[k]}</p><Link href={`/insurance#${k}`} tabIndex={i === open ? 0 : -1}>View coverage</Link></div>
      </li>))}
    </ul>
  );
}
