"use client";
import { useState } from "react";
import { addDays, basisOf, daysBetween, money, niceDate, plural, proRata } from "@/lib/pricing";
import { bandsOf } from "@/lib/line";
import { Range } from "./range";
import { PolicyLine } from "./policy-line";
import type { Entry } from "@/lib/services";

type Cover = { id: string; name: string; insured_value: number; annual: number; effective_date: string; product: string; ended_on: string | null; replaces: string | null };
const least = (a: string, b: string) => (a < b ? a : b);
const most = (a: string, b: string) => (a > b ? a : b);

/** Insurance is value multiplied by time, so cover is drawn as time. A corrected week is a visible piece of the bar.
 *  Slide to any day to see what was in force and how much of the money was used by then. */
export function CoverTimeline({ policy, covers, ledger, today }: { policy: { start_date: string; end_date: string; cancelled_on: string | null; rated_from: string | null }; covers: Cover[]; ledger: Entry[]; today: string }) {
  const { start_date: start, end_date: end } = policy, last = policy.cancelled_on ?? end;
  const span = daysBetween(start, end), term = daysBetween(policy.rated_from ?? start, end), at = (d: string) => (daysBetween(start, d) / span) * 100;
  const Piece = ({ from, to, kind }: { from: string; to: string; kind: string }) => (to > from ? <i className={kind} style={{ left: `${at(from)}%`, width: `${at(to) - at(from)}%` }} /> : null);
  const now = today >= start && today < end ? at(today) : null;
  const [day, setDay] = useState(() => most(start, least(today, end)));
  const stopOf = (c: Cover) => least(c.ended_on ?? end, last), inForce = covers.filter((c) => c.effective_date <= day && day < stopOf(c));
  const billed = ledger.filter((l) => l.coverage_id).reduce((n, l) => n + l.amount, 0);
  const used = Math.min(billed, covers.reduce((n, c) => n + proRata(c.annual, Math.max(0, daysBetween(c.effective_date, least(day, stopOf(c)))), term), 0));
  return (
    <div className="timeline">
      <div className="day" aria-live="polite"><div><small>{day === today ? "Today" : "On"}</small><b>{niceDate(day)}</b></div><div><small>Covers in force</small><b>{inForce.length}</b></div><div><small>Used by then</small><b>{money(used)}</b></div><div><small>Not used yet</small><b>{money(billed - used)}</b></div></div>
      <PolicyLine bands={bandsOf(policy, covers)} span={span} today={daysBetween(start, day)} label={`Your policy year. ${covers.map((c) => c.name).join(", ")}. The taller it is, the more a day costs.`} />
      <Range min={0} max={span} value={daysBetween(start, day)} aria-label="Pick a day in the policy year" aria-valuetext={niceDate(day)} onChange={(e) => setDay(addDays(start, Number(e.target.value)))} />
      <div className="axis"><span>{niceDate(start)}</span>{now !== null && <b style={{ left: `clamp(8.2rem, ${now}%, calc(100% - 8.2rem))` }}>Today</b>}<span>{niceDate(end)}</span></div>
      <p className="keyline"><i className="on" />Used <i className="left" />Still to come {(policy.cancelled_on || covers.some((c) => c.ended_on && !covers.some((x) => x.replaces === c.id))) && <><i className="off" />Given back</>}</p>
      <h2 className="small">Cover by cover</h2>
      <ul>{covers.map((c) => {
        const stop = least(c.ended_on ?? end, last), replaced = covers.some((x) => x.replaces === c.id);
        const original = ledger.find((l) => l.coverage_id === c.id && l.type === "charge");
        const first = original?.calc?.kind === "charge" ? original.calc.from : c.effective_date;
        const moved = daysBetween(c.effective_date, first), days = Math.max(0, daysBetween(c.effective_date, stop));
        const change = ledger.filter((l) => l.coverage_id === c.id && l.type === "correction").reduce((n, l) => n + l.amount, 0);
        const cost = ledger.filter((l) => l.coverage_id === c.id).reduce((n, l) => n + l.amount, 0);
        const daily = c.annual / term, exact = Number.isInteger(daily);
        return (
          <li key={c.id} className={inForce.includes(c) ? "" : "resting"}>
            <div className="cover-top"><b>{c.name}</b><span><small>{basisOf(c.product)}</small> {money(c.insured_value)}</span></div>
            <div className="track" aria-hidden="true">
              <Piece kind={`on t-${c.product}`} from={most(c.effective_date, first)} to={stop} />
              {moved > 0 && <Piece kind="added" from={c.effective_date} to={least(first, stop)} />}
              {moved < 0 && <Piece kind="off" from={most(first, start)} to={least(c.effective_date, stop)} />}
              <Piece kind="off" from={most(stop, c.effective_date)} to={end} />
              <em style={{ left: `${at(day)}%` }} />
            </div>
            <p>{money(cost)} for {plural(days, "day")}, {exact ? "" : "about "}{money(Math.round(daily))} a day. {stop > c.effective_date ? `${niceDate(c.effective_date)} to ${niceDate(stop)}.` : "It never started."}</p>
            {moved !== 0 && <p className="moved"><i />Start date corrected from {niceDate(first)}: {plural(Math.abs(moved), "day")} {moved > 0 ? "more" : "fewer"}, {money(Math.abs(change))} {change >= 0 ? "added" : "taken off"}.</p>}
            {c.ended_on && c.ended_on <= last && <p className="moved cancelled"><i />{replaced ? `The amount changed on ${niceDate(c.ended_on)}. The new amount is listed separately.` : `Removed from ${niceDate(c.ended_on)}.`}</p>}
            {policy.cancelled_on && !(c.ended_on && c.ended_on <= last) && <p className="moved cancelled"><i />Cancelled. Days after {niceDate(stop)} aren't charged.</p>}
          </li>
        );
      })}</ul>
    </div>
  );
}
