"use client";
import { useRouter } from "next/navigation";
/** A dropdown that filters the page. `keep` holds the other filters already in the address. */
export function Pick({ name, label, value, options, keep = {} }: { name: string; label: string; value: string; options: [string, string][]; keep?: Record<string, string> }) {
  const router = useRouter();
  return <select className="pick" aria-label={label} value={value} onChange={(e) => router.push("?" + new URLSearchParams({ ...keep, [name]: e.target.value }), { scroll: false })}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>;
}
