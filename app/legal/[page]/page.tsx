import Link from "next/link";
import { notFound } from "next/navigation";
import { Site } from "@/components/site";
import { DOCS, TERMS } from "@/lib/legal";
type P = { params: Promise<{ page: string }> };
const find = async ({ params }: P) => { const { page } = await params; return Object.hasOwn(DOCS, page) ? { page, doc: DOCS[page] } : notFound(); };
export const generateStaticParams = () => Object.keys(DOCS).map((page) => ({ page }));
export async function generateMetadata(p: P) { return { title: `${(await find(p)).doc.title}: Corgi (unofficial trial demo)` }; }
export default async function Page(p: P) {
  const { page, doc } = await find(p);
  return <Site><div className="doc"><nav aria-label="Trust pages">{Object.entries(DOCS).map(([k, d]) => <Link key={k} href={`/legal/${k}`} aria-current={k === page ? "page" : undefined}>{d.title}</Link>)}<Link href="/contact">Contact</Link></nav>
    <article><h1>{doc.title}</h1><p className="sub">{doc.intro}</p><p className="note plain"><b>Sample wording for a work trial.</b> It isn't legal advice or a real contract. A lawyer would write the real one.</p>
      {doc.parts.map(([h, t]) => <section key={h}><h2>{h}</h2>{Array.isArray(t) ? <ul>{t.map((x) => <li key={x}>{x}</li>)}</ul> : <p>{t}</p>}</section>)}
      <p className="fine">Version: {TERMS}.</p></article></div></Site>;
}
