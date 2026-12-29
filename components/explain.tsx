import { addDays, daysBetween, money, niceDate, plural, type Calc } from "@/lib/pricing";
import { sliceOf } from "@/lib/line";

/** One line on the bill, as a piece of the year. */
export function Picture({ calc, policy }: { calc: Calc | null; policy: { start: string; end: string } }) {
  const s = sliceOf(calc, policy.end);
  if (!s || s.days <= 0) return null;
  const start = s.from < policy.start ? s.from : policy.start, span = daysBetween(start, policy.end), at = (d: string) => (daysBetween(start, d) / span) * 100;
  const daily = s.annual / s.termDays, exact = Number.isInteger(daily), mid = Math.min(80, Math.max(20, (at(s.from) + at(s.to)) / 2));
  return (
    <figure className="picture">
      <div className="ptag" style={{ left: `${mid}%` }}>{plural(s.days, "day")} {s.kind === "back" ? "credited" : calc?.kind === "charge" ? "charged" : "added"}</div>
      <div className="ptrack" aria-hidden="true">{s.rest && <i className="rest" style={{ left: `${at(s.rest[0])}%`, width: `${at(s.rest[1]) - at(s.rest[0])}%` }} />}<i className={s.kind} style={{ left: `${at(s.from)}%`, width: `${at(s.to) - at(s.from)}%` }} /></div>
      <div className="ends"><span>{niceDate(start)}</span><span>{niceDate(policy.end)}</span></div>
      <figcaption>{s.kind === "back" ? "Credited" : "Charged"} period within the policy term: {niceDate(s.from)} to {niceDate(addDays(s.to, -1))}, {exact ? "" : "about "}{money(Math.round(daily))} per day.</figcaption>
    </figure>
  );
}
