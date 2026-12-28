import { money, niceDate } from "@/lib/pricing";
import type { Row } from "@/lib/db";
const STEPS = ["Reported", "Being looked at", "Decided"];
const NOW: Record<string, string> = { New: "We have it. Someone will read it next.", Reviewing: "Someone is reading it now.", Approved: "We agreed to pay this claim. Sending the money isn't built in this demo.", Declined: "We can't pay this claim. Contact us if you think that's wrong." };
export function ClaimTrack({ k }: { k: Row }) {
  const at = k.status === "New" ? 0 : k.status === "Reviewing" ? 1 : 2;
  return <li className="claim"><div className="cover-top"><b>{k.cover}</b><span>{k.number}</span></div><p className="sub">{niceDate(k.happened_on)}, about {money(k.estimate)}. {k.what}</p>
    <ol className="track3">{STEPS.map((s, i) => <li key={s} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}>{i === 2 && at === 2 ? k.status : s}</li>)}</ol><p>{NOW[k.status]}</p></li>;
}
