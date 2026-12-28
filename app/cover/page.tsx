import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Due, Timeline, WhyDue } from "@/components/policy-parts";
import { Covered } from "@/components/covered";
import { Go } from "@/components/ui";
import { pay } from "../actions";
import { myPolicy } from "@/lib/load";
import { getBrokerUser, quotesFor } from "@/lib/sales";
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
  const soon = t < p.start_date ? p.start_date : t, agent = p.agent_id ? await getBrokerUser(p.agent_id) : null;
  return (
    <Portal me={me} at="/cover" notice={await searchParams}>
      <Head title={title} sub={`Policy ${p.number}, ${active ? `until ${niceDate(p.end_date)}` : `ended ${niceDate(p.cancelled_on)}`}.`}>
        <Due cents={v.balance} />{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={p.id} /><Go>{`Pay ${money(v.balance)}`}</Go></form>}</Head>
      <nav className="tiles" aria-label="Most used">
        <Link href="/cover/billing"><b>See my bill</b><small>{v.balance > 0 ? `${money(v.balance)} to pay` : "Nothing to pay"}</small></Link>
        <Link href={`/policies/${p.id}/certificate`}><b>Prove I'm covered</b><small>Certificate or live link</small></Link>
        <Link href="/cover/claims"><b>Report a claim</b><small>And follow it</small></Link>
        {v.coverages.some((c) => c.product === "auto") ? <Link href={`/policies/${p.id}/cards`}><b>Vehicle cards</b><small>One for each vehicle</small></Link> : <Link href="/cover/documents"><b>Documents</b><small>Always up to date</small></Link>}</nav>
      <WhyDue v={v} />
      <div className="main2"><section><h2>What's covered, and when</h2><Timeline v={v} today={t} /></section>
        {active && t < p.end_date && <Covered addTo={`/policies/${p.id}/add`} held={v.coverages.filter((c) => !c.ended_on || c.ended_on > soon).filter((c) => c.effective_date <= soon).map((c) => ({ product: c.product, name: c.name, value: c.insured_value }))} />}</div>
      {active && <section><h2>Something changed?</h2><ul className="links">
        <Row href={`/policies/${p.id}/start-date`} title="A start date is wrong" text="See the cost before you agree to it" />
        <Row href={`/policies/${p.id}/add`} title="I need more cover" text="Add a vehicle or another kind of insurance, and pay only for the days left" />
        <Row href={`/policies/${p.id}/change`} title="An amount should change" text="Raise it, lower it or remove a cover, and see the difference first" />
        <Row href="/cover/claims" title="Something happened" text="Tell us about damage, theft, an injury or a hack" />
        <Row href={`/policies/${p.id}/cancel`} title="I want to cancel" text="Get back the days you haven't used" /></ul></section>}
      <section><h2>More</h2><ul className="links"><Row href="/cover/renewal" title="Renewal" text="When your year ends, and what the next one could cost" /><Row href="/cover/changes" title="Changes" text="Everything that's happened on this policy" /><Row href="/cover/quotes" title="Quotes" text="Quotes you've started" />
        {agent && <li><a href={`mailto:${agent.email}`}><span><b>Ask {agent.name}</b><small>Your broker at {agent.broker}</small></span><span>{agent.email}</span></a></li>}</ul></section>
    </Portal>
  );
}
