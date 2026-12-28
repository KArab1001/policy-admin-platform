import Link from "next/link";
import { Brand } from "./brand";
import { Seen } from "./seen";
import { Film } from "./film";
import { Photo, type PhotoName } from "./photo";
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
      <header className="bar1"><Brand href="/" />
        <nav aria-label="Main"><Menu title="Cover">{covers}</Menu><Menu title="Businesses">{trades}</Menu><Link href="/brokers">Brokers</Link><Link href="/claims">Claims</Link><Link href="/help">Help</Link></nav>
        <div className="acts"><div className="onphone"><Menu title="Menu" className="btn line"><Link href="/insurance">What we cover</Link><Link href="/brokers">Brokers</Link><Link href="/claims">Claims</Link><Link href="/help">Help</Link><Link href="/signin">Customer login</Link><Link href="/signin?as=broker">Broker login</Link></Menu></div><div className="notphone"><Menu title="Log in" className="btn line"><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link></Menu></div><Link className="btn" href="/get-started"><span className="long">Get my price</span><span className="tiny">Get my price</span></Link></div></header>
      <main>{children}</main><Seen />
      <footer><nav aria-label="Cover"><b>Cover</b>{covers}</nav><nav aria-label="Businesses"><b>Businesses</b>{trades}</nav>
        <nav aria-label="Help"><b>Help</b><Link href="/help">Help centre</Link><Link href="/contact">Contact</Link><Link href="/claims">Claims help</Link><Link href="/legal/refunds">Refunds</Link><Link href="/legal/complaints">Complaints</Link><Link href="/legal/accessibility">Accessibility</Link></nav>
        <nav aria-label="Trust"><b>Trust</b><Link href="/legal/terms">Terms of use</Link><Link href="/legal/policy">Policy wording</Link><Link href="/legal/privacy">Privacy</Link><Link href="/legal/licensing">Licensing</Link><Link href="/legal/security">Security</Link></nav>
        <nav aria-label="Log in"><b>Log in</b><Link href="/signin">Customer</Link><Link href="/signin?as=broker">Broker</Link><Link href="/signin?as=admin">Staff</Link></nav>
        <div><Brand href="/" tag="" /><p className="fine">Work trial demo. Everything here is made up. Logo used with Corgi's permission. Photos and clips from Pexels.</p></div></footer>
    </div>
  );
}
/** A headline over a real photo. With `film`, the photo is a short clip that freezes. */
export const Lead = ({ title, photo, film, children }: { title: string; photo: PhotoName; film?: boolean; children?: React.ReactNode }) => (
  <section className="lead"><div className="say1"><h1>{title}</h1><div>{children}</div></div><div className="frames wideshot"><Photo name={photo} w={1600} h={900} className="on settle" />{film && <Film trade={photo} />}</div></section>);
/** The last thing on a page: one photo, one thing to do. */
export const Finale = ({ title, text, photo, children }: { title: string; text: string; photo: PhotoName; children: React.ReactNode }) => (
  <section className="band rise"><div className="billboard short"><Photo name={photo} w={1600} h={900} decorative /><article><h2>{title}</h2><p>{text}</p><div className="acts">{children}</div></article></div></section>);
