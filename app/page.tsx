import Link from "next/link";
import { Photo, type PhotoName } from "@/components/photo";
import { ClaimSteps, Covers, TryDate } from "@/components/play";
import { PolicyLine } from "@/components/policy-line";
import { Site } from "@/components/site";
import { Stage } from "@/components/stage";
import { liveRates } from "@/lib/prices";
import { annualPremium, daily, money, proRata, usd } from "@/lib/pricing";

const REASONS: [string, string, string][] = [["My landlord wants proof", "property", "Cover what's inside, and send a certificate."], ["A client asked for it", "liability", "Pick the amount in your contract."], ["I'm hiring", "workers", "Look after staff who get hurt at work."], ["I bought a van", "auto", "Cover it from the day you got it."]];
const Day = ({ n, w, title, text, sum, photo, end, children }: { n: number; w: number; title: string; text: string; sum?: [string, string]; photo?: PhotoName; end?: boolean; children?: React.ReactNode }) => (
  <li className={end ? "end" : ""} style={{ ["--w" as string]: `${w}px` }}><p className="dayno">Day <b>{n}</b></p><i className="spine" aria-hidden="true" />
    <div className="moment"><div><h3>{title}</h3><p>{text}</p>{sum && <p className="sumup"><b>{sum[0]}</b>{sum[1]}</p>}</div>{children ?? (photo && <div className="shot"><Photo name={photo} w={1100} h={800} /></div>)}</div></li>);

export const dynamic = "force-dynamic";
export default async function Home() {
  // One made-up flower shop, priced with today's list like everything else.
  const rates = await liveRates(), SHOP = annualPremium(12_000_000, rates.property) + annualPremium(100_000_000, rates.liability), VAN = annualPremium(4_000_000, rates.auto);
  const added = proRata(VAN, 245, 365), early = proRata(VAN, 252, 365) - added;
  const back = annualPremium(12_000_000, rates.property) - proRata(annualPremium(12_000_000, rates.property), 300, 365) + annualPremium(100_000_000, rates.liability) - proRata(annualPremium(100_000_000, rates.liability), 300, 365) + (added + early) - proRata(VAN, 187, 365);
  const YEAR = [{ key: "p", label: "Shop", annual: SHOP, from: 0, to: 300, until: 365 }, { key: "v", label: "Van", annual: VAN, from: 113, to: 300, until: 365 }];
  return (
    <Site>
      <div className="frame"><Stage rates={rates} /></div>
      <section className="reasons"><h2>Why do you need it?</h2><ul>{REASONS.map(([t, k, d]) => <li key={k}><Link href={`/get-started?need=${k}`}><b>{t}</b><span>{d}</span></Link></li>)}</ul></section>
      <section className="story"><h2>One flower shop, one year</h2><p className="sub">Follow the orange line. It gets thicker when there's more cover, and stops when the cover does.</p>
        <ol>
          <Day n={1} w={20} title="The shop is covered" text="Four questions, one price. The certificate is ready as soon as the payment goes through." sum={[usd(SHOP), "for the year"]} photo="Retail shop" />
          <Day n={121} w={44} title="They buy a van" text="Cover starts that day. They only pay for the days left, and the first bill stays as it was." sum={[`+${money(added)}`, `for 245 days at ${daily(VAN)}`]} photo="auto" />
          <Day n={130} w={44} title="The van came a week earlier" text="Nobody starts again. Move the date, see the cost, and the difference goes on its own line. Try it."><TryDate rates={rates} /></Day>
          <Day n={190} w={44} title="A pipe bursts" text="They report it and watch it move. They see what we'd pay and why. Paying claims isn't built in this demo."><ClaimSteps /></Day>
          <Day n={300} w={44} end title="The shop closes" text="They cancel with one form. The days they didn't use come back, with no fee." sum={[`${money(back)} back`, "for 65 unused days"]}><div className="wholeyear"><PolicyLine bands={YEAR} span={365} label="The whole year: the shop from day 1, the van from day 114, and both ending after day 300." /><div className="ends"><span>Day 1</span><span>Day 365</span></div><p className="fine">Their whole year. Stripes are the days given back.</p></div></Day>
        </ol></section>
      <section className="band rise"><h2>What you can cover</h2><Covers rates={rates} /></section>
      <section className="band flush rise"><div className="billboard"><Photo name="vendor" w={1600} h={1000} decorative />
        <article><h2>See your own year</h2><p>Four questions. You see the price before we ask your name.</p><div className="acts"><Link className="btn" href="/get-started">Get my price</Link></div></article>
        <article><h2>Bring your clients</h2><p>Quote, issue and bill in one place. Earn 10% of what they pay.</p><div className="acts"><Link className="btn line" href="/brokers">For brokers</Link></div></article></div></section>
    </Site>
  );
}
