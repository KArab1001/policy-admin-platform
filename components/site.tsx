import Link from "next/link";
import { Brand } from "./brand";
import { Seen } from "./seen";
import { Art, type ArtName } from "./art";
import { MotionButton } from "./motion";
import { PRODUCTS } from "@/lib/pricing";
import { COVERS } from "@/lib/quote";

const Menu = ({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) => <details className="menu" name="site-menu"><summary className={className}>{title}</summary><div>{children}</div></details>;
const covers = COVERS.map((c) => <Link key={c} href={`/insurance#${c}`}>{PRODUCTS[c].label}</Link>);
/** The public pages share one header and footer. */
export function Site({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <p className="banner">Unofficial trial demo. Not real insurance.</p>
      <header className="bar1"><Brand href="/" tag="" />
        <nav aria-label="Main"><Menu title="Coverage">{covers}</Menu><Link href="/brokers">Brokers</Link><Link href="/claims">Claims</Link><Link href="/help">Help</Link></nav>
        <div className="acts"><div className="onphone"><Menu title="Menu" className="btn line"><Link href="/insurance">Coverage</Link><Link href="/brokers">Brokers</Link><Link href="/claims">Claims</Link><Link href="/help">Help</Link><Link href="/signin">Customer login</Link><Link href="/signin?as=broker">Broker login</Link></Menu></div><div className="notphone"><Menu title="Login" className="btn line"><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link></Menu></div><Link className="btn" href="/get-started">Quote</Link></div></header>
      <main>{children}</main><Seen />
      <footer className="sitefoot"><div className="maps"><nav aria-label="Coverage"><b>Coverage</b>{covers}</nav>
        <nav aria-label="Support"><b>Support</b><Link href="/help">Help</Link><Link href="/claims">Claims</Link><Link href="/contact">Contact</Link><Link href="/legal/complaints">Complaints</Link><Link href="/legal/accessibility">Accessibility</Link></nav>
        <nav aria-label="Legal"><b>Legal</b><Link href="/legal/terms">Terms</Link><Link href="/legal/policy">Policy wording</Link><Link href="/legal/refunds">Refunds</Link><Link href="/legal/privacy">Privacy</Link><Link href="/legal/licensing">Licensing</Link><Link href="/legal/security">Security</Link></nav>
        <nav aria-label="Login"><b>Login</b><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Staff</Link></nav></div>
        <div className="base"><Brand href="/" tag="" /><p>Work trial demo with sample data. Logo used with Corgi&rsquo;s permission. Not a Corgi product.</p><MotionButton /></div><div className="wordmark" aria-hidden="true"><img src="/corgi.svg" width={83} height={24} alt="" loading="lazy" /></div></footer>
    </div>
  );
}
/** A headline, one action, and a picture of what the page is about. The picture settles once, then stays still. */
export const Lead = ({ title, art, children }: { title: string; art: ArtName; children?: React.ReactNode }) => (
  <section className="opening"><div className="words"><h1>{title}</h1>{children}</div><Art name={art} /></section>);
/** A heading with a short list of terms beside it. */
export const Manage = ({ title, rows }: { title: string; rows: [string, string][] }) => <div className="beside"><h2>{title}</h2><dl>{rows.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></div>;
