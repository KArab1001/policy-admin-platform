import Link from "next/link";
import { Build } from "@/components/build";
import { Finale, Site } from "@/components/site";
import { liveRates } from "@/lib/prices";
import { today } from "@/lib/services";
export const metadata = { title: "Business insurance: Corgi (unofficial trial demo)" };

const FAQ = [
  ["Which cover do I need?", "Tell us what you do. We tick the usual ones, and you can change them."],
  ["Can I have more than one?", "Yes. Any mix, one bill."],
  ["When does cover start?", "Today, or any day in the next 60. If you've claimed in the last 3 years, an underwriter checks first."],
  ["Can I change it later?", "Any day. You only pay for the days you use."],
  ["Are these real prices?", "No. They're made up for this demo."],
];
export const dynamic = "force-dynamic";
export default async function Insurance() {
  const rates = await liveRates();
  return <Site>
    <Build rates={rates} today={today()} />
    <section className="band"><h2>Common questions</h2><div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <Finale title="Get a price for your business" text="Four questions. No card until you buy." photo="oven"><Link className="btn" href="/get-started">Get my price</Link></Finale>
  </Site>;
}
