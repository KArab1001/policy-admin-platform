import Link from "next/link";
import { notFound } from "next/navigation";
import { Chrome } from "@/components/chrome";
import { GUIDES, READERS } from "@/lib/help";
type P = { params: Promise<{ guide: string }> };
export const dynamic = "force-dynamic";
const find = async ({ params }: P) => { const { guide } = await params; return Object.hasOwn(GUIDES, guide) ? GUIDES[guide] : notFound(); };
export async function generateMetadata(p: P) { return { title: `${(await find(p)).title}: Corgi (unofficial trial demo)` }; }
export default async function Page(p: P) {
  const g = await find(p);
  return <Chrome><div className="helpdesk guide"><Link className="up" href={`/help?for=${g.for}`}>Help for {READERS[g.for].toLowerCase()}</Link><h1>{g.title}</h1><p className="sub">{g.intro}</p>
    <ol className="howto">{g.steps.map(([t, d]) => <li key={t}><h2>{t}</h2><p>{d}</p></li>)}</ol>
    {g.go && <div className="acts left"><Link className="btn" href={g.go[1]}>{g.go[0]}</Link></div>}
    {g.more && <section><h2>Next</h2><ul className="links">{g.more.map((k) => <li key={k}><Link href={`/help/${k}`}><span><b>{GUIDES[k].title}</b><small>{GUIDES[k].intro}</small></span></Link></li>)}</ul></section>}
    <p className="fine">Didn't answer it? <Link href="/contact">Send us a message</Link></p></div></Chrome>;
}
