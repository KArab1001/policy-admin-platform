import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Due, Timeline, WhyDue } from "@/components/policy-parts";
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
  const p = v.policy, t = today(), active = p.status === "active";
  const title = !active ? (p.cancelled_on <= t ? "Your cover has ended" : `Your cover ends ${niceDate(p.cancelled_on)}`) : t < p.start_date ? `Your cover starts ${niceDate(p.start_date)}` : t >= p.end_date ? "Your cover has ended" : `You're covered until ${niceDate(p.end_date)}`;
  const agent = p.agent_id ? await getBrokerUser(p.agent_id) : null;
  return (
    <Portal me={me} at="/cover" notice={await searchParams}>
      <Head title={title} sub={`${me.customer.business}, policy ${p.number}`}>
        <Due cents={v.balance} />{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={p.id} /><Go>{`Pay ${money(v.balance)}`}</Go></form>}</Head>
      <WhyDue v={v} />
      <section className="yearcard"><Timeline v={v} today={t} /></section>
      <div className="todo">
        {active && <section><h2>Change my cover</h2><ul className="links">
          <Row href={`/policies/${p.id}/start-date`} title="A start date is wrong" text="See the cost first" />
          <Row href={`/policies/${p.id}/add`} title="I need more cover" text="Pay only for the days left" />
          <Row href={`/policies/${p.id}/change`} title="An amount should change" text="Raise, lower or remove" />
          <Row href={`/policies/${p.id}/cancel`} title="I want to cancel" text="Get unused days back" /></ul></section>}
        <section><h2>Prove I'm covered</h2><ul className="links">
          <Row href={`/policies/${p.id}/certificate`} title="Certificate" text="Print it, or send a live link" />
          {v.coverages.some((c) => c.product === "auto") && <Row href={`/policies/${p.id}/cards`} title="Vehicle cards" text="One for each vehicle" />}
          <Row href="/cover/documents" title="All documents" text="Always up to date" />
          <Row href="/cover/renewal" title="Renewal" text="When your year ends" /></ul></section>
        <section><h2>Money and claims</h2><ul className="links">
          <Row href="/cover/billing" title="Explain my charges" text="Every line, with a picture" />
          <Row href="/cover/claims" title="Report a claim" text="And follow it" />
          <Row href="/cover/changes" title="What's changed" text="Everything, in order" />
          {agent && <li><a href={`mailto:${agent.email}`}><span><b>Ask {agent.name}</b><small>Your broker at {agent.broker}</small></span><span aria-hidden="true">→</span></a></li>}</ul></section></div>
      <p className="alsohere">Also here: <Link href="/cover/quotes">quotes you've started</Link> and <Link href="/cover/ai">letting your own AI read your cover</Link>.</p>
    </Portal>
  );
}
