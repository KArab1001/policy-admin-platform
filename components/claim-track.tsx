import { money, niceDate } from "@/lib/pricing";
import type { Row } from "@/lib/db";
const STEPS = ["Reported", "In review", "Decided"];
const NOW: Record<string, string> = { New: "Received and waiting for review.", Reviewing: "An adjuster is reviewing this claim.", Approved: "Approved for payment. Claim payments aren't part of this demo.", Declined: "Not covered under this policy. Contact us to appeal." };
export const ClaimPhotos = ({ k }: { k: Row }) => k.photos?.length ? <ul className="photos">{k.photos.map((id: string, i: number) => <li key={id}><a href={`/photos/${id}`} target="_blank"><img src={`/photos/${id}`} alt={`Photo ${i + 1} for claim ${k.number}`} loading="lazy" /></a></li>)}</ul> : null;
export function ClaimTrack({ k, children }: { k: Row; children?: React.ReactNode }) {
  const at = k.status === "New" ? 0 : k.status === "Reviewing" ? 1 : 2;
  return <li className="claim"><div className="cover-top"><b>{k.cover}</b><span>{k.number}</span></div><p className="sub">{niceDate(k.happened_on)}, about {money(k.estimate)}. {k.what}</p>
    <ol className="track3">{STEPS.map((s, i) => <li key={s} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}>{i === 2 && at === 2 ? k.status : s}</li>)}</ol><p>{NOW[k.status]}</p><ClaimPhotos k={k} />{children}</li>;
}
