import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Due, Timeline, WhyDue } from "@/components/policy-parts";
import { Go } from "@/components/ui";
import { pay } from "../actions";
import { myPolicy } from "@/lib/load";
import { quotesFor } from "@/lib/sales";
import { syncPending, today } from "@/lib/services";
import { money, niceDate } from "@/lib/pricing";
export const dynamic = "force-dynamic";

const Row = ({ href, title, text }: { href: string; title: string; text: string }) => <li><Link href={href}><span><b>{title}</b><small>{text}</small></span><span aria-hidden="true">→</span></Link></li>;
export default async function Cover({ searchParams }: { searchParams: Promise<any> }) {
  let { me, v } = await myPolicy();
  if (!v) {
    for (const q of await quotesFor(me.customer.id)) if (q.policy_id && q.status === "open") await syncPending(q.policy_id);
    ({ me, v } = await myPolicy());
    if (!v) redirect("/cover/quotes");
  }
  const p = v.policy, t = today(), first = me.customer.owner.split(" ")[0], active = p.status === "active";
  const title = !active ? (p.cancelled_on <= t ? "Your cover has ended" : `Your cover ends ${niceDate(p.cancelled_on)}`) : t < p.start_date ? `Your cover starts ${niceDate(p.start_date)}` : t >= p.end_date ? "Your cover has ended" : `You're covered, ${first}`;
  return (
    <Portal me={me} at="/cover" notice={await searchParams}>
      <Head title={title} sub={`Policy ${p.number}, ${active ? `until ${niceDate(p.end_date)}` : `ended ${niceDate(p.cancelled_on)}`}.`}>
        <Due cents={v.balance} />{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={p.id} /><Go>{`Pay ${money(v.balance)}`}</Go></form>}</Head>
      <WhyDue v={v} />
      <section><h2>What's covered, and when</h2><Timeline v={v} today={t} /></section>
      {active && <section><h2>Something changed?</h2><ul className="links">
        <Row href={`/policies/${p.id}/start-date`} title="A start date is wrong" text="See the cost before you agree to it" />
        <Row href={`/policies/${p.id}/add`} title="I need more cover" text="Add a vehicle or another kind of insurance, and pay only for the days left" />
        <Row href={`/policies/${p.id}/change`} title="An amount should change" text="Raise it, lower it or remove a cover, and see the difference first" />
        <Row href="/cover/claims" title="Something happened" text="Tell us about damage, theft, an injury or a hack" />
        <Row href={`/policies/${p.id}/cancel`} title="I want to cancel" text="Get back the days you haven't used" /></ul></section>}
    </Portal>
  );
}
