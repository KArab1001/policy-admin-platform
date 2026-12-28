import Link from "next/link";

/** The public pages share one header, shortcut strip and footer. */
export function Site({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <p className="banner">Built for the Corgi work trial. An unofficial demo, not a Corgi product or real insurance.</p>
      <header className="bar1"><Link href="/" className="brand">Corgi</Link>
        <nav aria-label="Main"><Link href="/insurance">Insurance</Link><Link href="/brokers">Brokers</Link><Link href="/claims">Report a claim</Link></nav>
        <div className="acts"><details className="login"><summary className="btn line">Log in</summary><div><Link href="/signin">Insurance login</Link><Link href="/signin?as=broker">Broker login</Link><Link href="/signin?as=admin">Admin login</Link></div></details><Link className="btn" href="/get-started">Get started</Link></div></header>
      <main>{children}</main>
      <Quick />
      <footer><Link href="/" className="brand">Corgi</Link>
        <nav aria-label="Insurance"><b>Insurance</b><Link href="/insurance">All five kinds</Link><Link href="/get-started">Get a quote</Link><Link href="/signin">Insurance login</Link></nav>
        <nav aria-label="Claims"><b>Claims</b><Link href="/claims">Claims help</Link><Link href="/cover/claims">Report a claim</Link></nav>
        <nav aria-label="Partners"><b>Partners</b><Link href="/brokers">For brokers</Link><Link href="/signin?as=broker">Broker login</Link><Link href="/signin?as=admin">Admin login</Link></nav>
        <p className="fine">Unofficial work trial demo. Businesses, people, prices and terms are made up. Artwork is our own.</p></footer>
    </div>
  );
}
export const Quick = () => <nav className="quick" aria-label="Shortcuts"><span>Go directly to</span><Link href="/get-started">Get a quote</Link><Link href="/insurance">Business insurance</Link><Link href="/claims">File a claim</Link><Link href="/brokers">For brokers</Link></nav>;
/** A headline in two tones: what it is, then who it's for. */
export const Lead = ({ title, more, children }: { title: string; more: string; children?: React.ReactNode }) => <section className="lead"><h1>{title}<span>{more}</span></h1>{children}</section>;
