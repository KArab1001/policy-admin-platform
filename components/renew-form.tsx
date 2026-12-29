"use client";
import Link from "next/link";
import { useState } from "react";
import { renewPolicy } from "@/app/actions";
import { annualPremium, basisOf, pct, usd } from "@/lib/pricing";
import { limitsFor } from "@/lib/quote";
import type { RenewLine } from "@/lib/renew";
import { Go } from "./ui";
const dollars = (c: number) => (c / 100).toLocaleString("en-US");
const read = (s: string) => Math.round(Number(s.replace(/[$,\s]/g, "")) * 100);
/** Next year's premium, worked out beside each amount as it changes. The server works it out again. */
export function RenewForm({ policyId, lines, customer, disabled }: { policyId: string; lines: RenewLine[]; customer: boolean; disabled?: boolean }) {
  const [typed, setTyped] = useState<Record<string, string>>(Object.fromEntries(lines.map((l) => [l.id, dollars(l.insuredValue)])));
  const set = (id: string, v: string) => setTyped((x) => ({ ...x, [id]: v }));
  const next = lines.map((l) => { const n = read(typed[l.id]); return Number.isFinite(n) && n > 0 ? annualPremium(n, l.rateBps) : null; });
  const total = next.some((n) => n === null) ? null : next.reduce<number>((n, x) => n + x!, 0), was = lines.reduce((n, l) => n + l.before, 0);
  return <form action={renewPolicy} className="renewal"><input type="hidden" name="policyId" value={policyId} /><input type="hidden" name="shown" value={total ?? 0} />
    <div className="scroll"><table><thead><tr><th scope="col">Coverage</th><th scope="col">Limit or value (USD)</th><th scope="col" className="r">This term</th><th scope="col" className="r">Renewal</th></tr></thead>
      <tbody>{lines.map((l, i) => { const set1 = limitsFor(l.product); return <tr key={l.id}><th scope="row">{l.name}<small className="under">{basisOf(l.product)}, {pct(l.rateBps)}</small></th>
        <td data-h="Limit or value (USD)">{set1 ? <select name={`amount_${l.id}`} aria-label={`${l.name} limit`} value={typed[l.id]} onChange={(e) => set(l.id, e.target.value)}>{set1.map((n) => <option key={n}>{dollars(n)}</option>)}</select> : <input name={`amount_${l.id}`} aria-label={`${l.name} value`} inputMode="decimal" required value={typed[l.id]} onChange={(e) => set(l.id, e.target.value)} />}</td>
        <td className="r" data-h="This term">{usd(l.before)}</td><td className="r" data-h="Renewal">{next[i] === null ? "–" : usd(next[i]!)}</td></tr>; })}</tbody>
      <tfoot><tr><th scope="row" colSpan={2}>Annual premium</th><td className="r" data-h="This term">{usd(was)}</td><td className="r" data-h="Renewal" aria-live="polite"><b>{total === null ? "–" : usd(total)}</b></td></tr></tfoot></table></div>
    <label className="tick"><input type="checkbox" name="agree" required /><span>{customer ? "The amounts above are correct and I accept the" : "The client confirmed these amounts and accepted the"} <Link href="/legal/terms" target="_blank">terms</Link>.</span></label>
    <Go disabled={disabled || total === null}>Renew</Go></form>;
}
