import Link from "next/link";
import { Photo, type PhotoName } from "./photo";
/** Sign-up, quote and change screens: the numbers on a card over a photo of the kind of business it is, one question beside it. */
export function Flow({ photo = "vendor", links, line, slip, home = "/", tag, className = "", children }: { photo?: PhotoName; links?: React.ReactNode; line?: string; slip: React.ReactNode; home?: string; tag?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className="flow">
      <header className="top"><Link href={home} className="brand">Poise<small>{tag ?? "for the Corgi work trial"}</small></Link><nav className="pills" aria-label="Account">{links}</nav></header>
      <div className="split"><section className="panel" aria-live="polite"><Photo name={photo} w={1300} h={867} decorative />{line && <p className="skyline">{line}</p>}<div className="slip">{slip}</div></section><main className={`pane ${className}`}>{children}</main></div>
    </div>
  );
}
