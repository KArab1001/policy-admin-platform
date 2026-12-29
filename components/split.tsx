"use client";
import { useState } from "react";
/** One policy year split at a cancellation day: what was used is paid for, and the rest goes back. */
export function Split() {
  const [day, setDay] = useState(146);
  return <div className="split"><h3>If a policy is canceled part way</h3><p>Move the slider to pick the day.</p>
    <div className="year" aria-hidden="true"><span style={{ flexGrow: day }} /><i style={{ flexGrow: 365 - day }} /></div>
    <input type="range" min={1} max={364} value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label="Cancellation day" aria-valuetext={`Day ${day} of 365`} />
    <dl><div className="used"><dt>Covered and paid for</dt><dd>{day} days</dd></div><div className="unused"><dt>Refunded</dt><dd>{365 - day} days</dd></div></dl><p>There is no cancellation fee.</p></div>;
}
