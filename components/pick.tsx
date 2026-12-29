"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
/** A dropdown that filters the page. `keep` holds the other filters already in the address. */
export function Pick({ name, label, value, options, keep = {} }: { name: string; label: string; value: string; options: [string, string][]; keep?: Record<string, string> }) {
  const router = useRouter(), [busy, go] = useTransition();
  return <select className="pick" aria-busy={busy} aria-label={label} value={value} onChange={(e) => { const to = "?" + new URLSearchParams({ ...keep, [name]: e.target.value }); go(() => router.push(to, { scroll: false })); }}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
}
