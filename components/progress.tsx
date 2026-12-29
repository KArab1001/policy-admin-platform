"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
/** A thin bar while the next page loads. The page you are on stays usable, so nothing jumps, and redirects and 404s keep their real status codes. */
export function Progress() {
  const here = `${usePathname()}?${useSearchParams()}`, [from, setFrom] = useState<string | null>(null), on = from === here;
  useEffect(() => {
    const start = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
      if (a.pathname + a.search !== location.pathname + location.search) setFrom(here);
    };
    document.addEventListener("click", start);
    return () => document.removeEventListener("click", start);
  }, [here]);
  // A link that sends you back to where you were never changes the address, so the bar gives up on its own.
  useEffect(() => { if (!on) return; const t = setTimeout(() => setFrom(null), 8000); return () => clearTimeout(t); }, [on]);
  return on ? <><div className="loading" /><p className="sr" role="status">Loading</p></> : null;
}
