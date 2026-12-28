import Link from "next/link";

/** The public pages share one header and footer. */
export function Site({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <p className="banner">Unofficial demo for the Corgi work trial. Not a Corgi product or real insurance.</p>
      <header className="bar1"><Link href="/" className="brand">Corgi</Link>
        <nav aria-label="Main"><Link href="/insurance">Insurance</Link><Link href="/claims">Claims</Link><Link href="/brokers">Brokers</Link></nav>
        <div className="acts"><details className="login"><summary className="btn line">Log in</summary><div><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Admin</Link></div></details><Link className="btn go" href="/get-started"><span className="long">Get an instant quote</span><span className="tiny">Instant quote</span></Link></div></header>
      <main>{children}</main>
      <footer><div><Link href="/" className="brand">Corgi</Link><p className="fine">Unofficial work trial demo. Everything here is made up. Artwork is our own.</p></div>
        <nav aria-label="Insurance"><b>Insurance</b><Link href="/insurance">What we cover</Link><Link href="/get-started">Get an instant quote</Link><Link href="/signin">Customer login</Link></nav>
        <nav aria-label="Claims"><b>Claims</b><Link href="/claims">Claims help</Link><Link href="/cover/claims">Report a claim</Link></nav>
        <nav aria-label="Brokers"><b>Brokers</b><Link href="/brokers">How it works</Link><Link href="/signin?as=broker">Broker login</Link><Link href="/signin?as=admin">Admin login</Link></nav></footer>
    </div>
  );
}
/** A headline, then who it's for. */
export const Lead = ({ title, more, children }: { title: string; more: string; children?: React.ReactNode }) => <section className="lead"><h1>{title} <em>{more}</em></h1>{children}</section>;
