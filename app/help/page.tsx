import Link from "next/link";
import { Chrome } from "@/components/chrome";
import { HelpSearch } from "@/components/help-search";
import { FAQS, GUIDES, READERS, type Reader } from "@/lib/help";
import { getMe } from "@/lib/session";
export const dynamic = "force-dynamic";
export const metadata = { title: "Help: Corgi (unofficial trial demo)" };
export default async function Help({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { for: f } = await searchParams, me = await getMe();
  const reader: Reader = !me && f === "brokers" ? "brokers" : me?.role === "broker" ? "brokers" : me?.role === "admin" ? "staff" : "customers";
  // Someone logged in only needs help for their own account.
  return <Chrome><div className="helpdesk"><h1>Help</h1><HelpSearch />
    {!me && <nav className="seg" aria-label="Account type">{(["customers", "brokers"] as const).map((k) => <Link key={k} href={`/help?for=${k}`} aria-current={k === reader ? "page" : undefined}>{READERS[k]}</Link>)}</nav>}
    {reader === "customers" && <section className="faq"><h2>Common questions</h2>{FAQS.map((x) => <details key={x.q}><summary>{x.q}</summary><p>{x.a} <Link href={`/help/${x.guide}`}>View guide</Link></p></details>)}</section>}
    <section><h2>Guides</h2><ul className="links">{Object.entries(GUIDES).filter(([, g]) => g.for === reader).map(([k, g]) => <li key={k}><Link href={`/help/${k}`}><span><b>{g.title}</b></span><span aria-hidden="true">→</span></Link></li>)}</ul></section>
    <p><Link href="/contact">Contact support</Link></p></div></Chrome>;
}
