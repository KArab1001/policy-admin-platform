import Link from "next/link";
/** Quote and change screens: the form on the left, what it does to the premium on the right. */
export function Flow({ back, step, title, sub, slip, wide, stage, children }: { stage?: React.ReactNode; back: { href: string; label: string }; step?: string; title: string; sub?: string; slip: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  return <>
    <Link className="up" href={back.href}>{back.label}</Link>
    <div className="head"><div><h1>{title}</h1>{(sub || step) && <p className="sub">{step ?? sub}</p>}</div></div>
    {stage}
    <div className={wide ? "work wide" : "work"}><div className="job">{children}</div><aside className="slip" aria-live="polite">{slip}</aside></div>
  </>;
}
