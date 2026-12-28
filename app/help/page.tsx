import Link from "next/link";
import { Chrome } from "@/components/chrome";
import { HelpSearch } from "@/components/help-search";
import { FAQS, GUIDES, READERS, type Reader } from "@/lib/help";
import { getMe } from "@/lib/session";
export const dynamic = "force-dynamic";
export const metadata = { title: "Help: Corgi (unofficial trial demo)" };
export default async function Help({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { for: f } = await searchParams, me = await getMe();
  const reader: Reader = f && Object.hasOwn(READERS, f) ? (f as Reader) : me?.role === "broker" ? "brokers" : me?.role === "admin" ? "staff" : "customers";
  return <Chrome><div className="helpdesk"><h1>How can we help?</h1><HelpSearch />
    <nav className="seg" aria-label="Who are you?">{Object.entries(READERS).map(([k, t]) => <Link key={k} href={`/help?for=${k}`} aria-current={k === reader ? "page" : undefined}>{t}</Link>)}</nav>
    <ul className="guides">{Object.entries(GUIDES).filter(([, g]) => g.for === reader).map(([k, g]) => <li key={k}><Link href={`/help/${k}`}><b>{g.title}</b><span>{g.intro}</span></Link></li>)}</ul>
    {reader === "customers" && <div className="questions">{(["Buying", "Money", "Changes and claims"] as const).map((t) => <section key={t} className="faq"><h2>{t}</h2>{FAQS.filter((x) => x.topic === t).map((x) => <details key={x.q}><summary>{x.q}</summary><p>{x.a} {x.guide ? <Link href={`/help/${x.guide}`}>Read the guide</Link> : <Link href="/contact?about=A%20complaint">Send a complaint</Link>}</p></details>)}</section>)}</div>}
    <p className="note plain">Still stuck? <Link href="/contact">Send us a message</Link>. This is a demo, so nobody is on call.</p></div></Chrome>;
}
