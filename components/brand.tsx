import Link from "next/link";
/** Corgi's logo, used with permission for this trial. The label stays beside it, so nobody takes this for the real site. */
export function Brand({ href, tag = "unofficial trial demo" }: { href?: string; tag?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  const inside = <><img src="/corgi.svg" alt="Corgi" width={97} height={28} />{tag && <small>{tag}</small>}</>;
  return href ? <Link href={href} className="brand">{inside}</Link> : <p className="brand">{inside}</p>;
}
export const Legal = () => <nav className="legal noprint" aria-label="Terms and help">{[["Help", "/help"], ["Terms", "/legal/terms"], ["Refunds", "/legal/refunds"], ["Privacy", "/legal/privacy"], ["Complaints", "/legal/complaints"], ["Contact", "/contact"]].map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>;
