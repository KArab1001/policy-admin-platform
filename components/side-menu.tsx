"use client";
import { useState } from "react";
/** On a phone, a long list of pages opens from a button. On a computer the list is always there and the button is hidden. */
export function SideMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className="btn line navbtn" aria-expanded={open} aria-controls="pages" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
    <nav id="pages" aria-label="Main" className={open ? "open" : ""} onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}>{children}</nav></>;
}
