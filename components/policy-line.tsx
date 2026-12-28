import type { Band } from "@/lib/line";
import { cellsOf } from "@/lib/line";

/** The policy, drawn. Left to right is the year. The taller it is, the more a day costs.
 *  Days gone are solid, days left are pale, and days given back are striped. */
export function PolicyLine({ bands, span, today, label, max = 0, className = "" }: { bands: Band[]; span: number; today?: number; label: string; max?: number; className?: string }) {
  const cells = cellsOf(bands, span, today === undefined ? [] : [today]);
  const top = Math.max(max, 1, ...cells.map((c) => c.parts.reduce((n, p) => n + p.annual, 0)));
  // Each cover's name goes on its widest piece, and only where it fits.
  const widest = new Map<string, number>();
  cells.forEach((c, i) => c.parts.forEach((p) => { const j = widest.get(p.key); if (p.kind === "on" && (j === undefined || c.to - c.from > cells[j].to - cells[j].from)) widest.set(p.key, i); }));
  return (
    <div className={`pline ${className}`} role="img" aria-label={label}>
      {cells.map((c, i) => {
        const on = c.parts.filter((p) => p.kind === "on").length;
        return <div key={i} className="pcell" style={{ left: `${(c.from / span) * 100}%`, width: `${((c.to - c.from) / span) * 100}%` }}>
          {c.parts.map((p, j) => <i key={p.key} className={`${p.kind} ${p.tone ? `t-${p.tone}` : ""} ${p.kind === "on" && today !== undefined && c.from >= today ? "left" : ""} ${p.kind === "on" && j === on - 1 ? "crest" : ""}`} style={{ height: `${(p.annual / top) * 100}%` }}>
            {widest.get(p.key) === i && p.annual / top > 0.1 && <span>{p.label}</span>}</i>)}
        </div>;
      })}
      {today !== undefined && today > 0 && today < span && <em style={{ left: `${(today / span) * 100}%` }} />}
    </div>
  );
}
