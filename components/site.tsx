import Link from "next/link";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS, TRADES } from "@/lib/quote";

const Menu = ({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) => <details className="menu" name="site-menu"><summary className={className}>{title}</summary><div>{children}</div></details>;
const covers = COVERS.map((c) => <Link key={c} href={`/insurance#${c}`}>{PRODUCTS[c].label}</Link>);
const trades = TRADES.map((t) => <Link key={t} href={`/get-started?trade=${encodeURIComponent(t)}`}>{t}</Link>);
/** The public pages share one header and footer. */
export function Site({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <p className="banner">Unofficial demo for the Corgi work trial. Not a Corgi product or real insurance.</p>
      <header className="bar1"><Link href="/" className="brand">Poise<small>for the Corgi work trial</small></Link>
        <nav aria-label="Main"><Menu title="Cover">{covers}</Menu><Menu title="Businesses">{trades}</Menu><Link href="/brokers">Brokers</Link><Link href="/claims">Report a claim</Link></nav>
        <div className="acts"><Menu title="Log in" className="btn line"><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Admin</Link></Menu><Link className="btn" href="/get-started"><span className="long">Get an instant quote</span><span className="tiny">Instant quote</span></Link></div></header>
      <main>{children}</main>
      <footer><nav aria-label="Cover"><b>Cover</b>{covers}</nav><nav aria-label="Businesses"><b>Businesses</b>{trades}</nav>
        <nav aria-label="Claims"><b>Claims</b><Link href="/claims">Claims help</Link><Link href="/cover/claims">Report a claim</Link></nav>
        <nav aria-label="Log in"><b>Log in</b><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Admin</Link></nav>
        <div><Link href="/" className="brand">Poise</Link><p className="fine">Work trial demo. Everything here is made up. Photos and clips from Pexels.</p></div></footer>
    </div>
  );
}
/** A headline, then who it's for. */
export const Lead = ({ title, more, children }: { title: string; more: string; children?: React.ReactNode }) => <section className="lead"><h1>{title} {more}</h1>{children}</section>;
