import Link from "next/link";
/** Sign-up, quote and change screens: the numbers on a card over the sky, one question beside it. */
export function Flow({ links, sky, slip, home = "/", tag, className = "", children }: { links?: React.ReactNode; sky?: string; slip: React.ReactNode; home?: string; tag?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className="flow">
      <header className="top"><Link href={home} className="brand">Poise<small>{tag ?? "trial demo"}</small></Link><nav className="pills" aria-label="Account">{links}</nav></header>
      <div className="split"><section className="panel" aria-live="polite">{sky && <p className="skyline">{sky}</p>}<div className="slip">{slip}</div></section><main className={`pane ${className}`}>{children}</main></div>
    </div>
  );
}
