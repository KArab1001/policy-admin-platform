import Link from "next/link";
/** Sign-up, quote and change screens: the numbers on a card over a sunlit wall, one question beside it. */
export function Flow({ links, line, slip, home = "/", tag, className = "", children }: { links?: React.ReactNode; line?: string; slip: React.ReactNode; home?: string; tag?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className="flow">
      <header className="top"><Link href={home} className="brand">Poise<small>{tag ?? "trial demo"}</small></Link><nav className="pills" aria-label="Account">{links}</nav></header>
      <div className="split"><section className="panel" aria-live="polite">{line && <p className="skyline">{line}</p>}<div className="slip">{slip}</div></section><main className={`pane ${className}`}>{children}</main></div>
    </div>
  );
}
