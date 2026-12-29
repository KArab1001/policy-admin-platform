import Link from "next/link";
import { redirect } from "next/navigation";
import { Head, Portal } from "@/components/portal";
import { Coverages, RefundNote } from "@/components/policy-parts";
import { Term } from "@/components/term";
import { Go } from "@/components/ui";
import { Voyage } from "@/components/voyage";
import { pay, requote } from "../actions";
import { myPolicy } from "@/lib/load";
import { getBrokerUser, quotesFor } from "@/lib/sales";
import { canRenew } from "@/lib/renew";
import { rated, syncPending, today } from "@/lib/services";
import { money, niceDate, usd } from "@/lib/pricing";
export const dynamic = "force-dynamic";

const Row = ({ href, title, text }: { href: string; title: string; text: string }) => <li><Link href={href}><span><b>{title}</b><small>{text}</small></span><span aria-hidden="true">→</span></Link></li>;
export default async function Cover({ searchParams }: { searchParams: Promise<any> }) {
  let { me, v, others: old } = await myPolicy();
  if (!v) {
    for (const q of await quotesFor(me.customer.id)) if (q.policy_id && q.status === "open") await syncPending(q.policy_id);
    ({ me, v, others: old } = await myPolicy());
    if (!v) redirect("/cover/quotes");
  }
  const sp = await searchParams, paid = String(sp.ok ?? "").startsWith("Payment received"), p = v.policy, t = today(), active = p.status === "active";
  const next = old.find((x) => x.renews === p.id && x.status === "active"), renewing = canRenew(p, t) && !next;
  const status = !active ? (p.cancelled_on <= t ? "Canceled" : `Cancels ${niceDate(p.cancelled_on)}`) : t < p.start_date ? "Not yet effective" : t >= p.end_date ? "Expired" : "Active";
  const agent = p.agent_id ? await getBrokerUser(p.agent_id) : null, annual = v.coverages.filter((c) => !c.ended_on).reduce((n, c) => n + c.annual, 0);
  return (
    <>{paid && <Voyage leaving />}<Portal me={me} at="/cover" notice={sp}>
      <Head title={me.customer.business} sub={`Policy ${p.number}`}>{v.balance > 0 && <form action={pay}><input type="hidden" name="policyId" value={p.id} /><Go>Pay</Go></form>}{!active && <form action={requote}><Go className={v.balance > 0 ? "btn line" : "btn"}>Quote</Go></form>}</Head>
      <RefundNote cents={v.balance} />
      {active && t >= p.start_date && t < p.end_date && <Term today={t} policy={{ start: p.start_date, rated: rated(p), end: p.end_date, balance: v.balance }} covers={v.coverages.map((c) => ({ id: c.id, name: c.name, product: c.product, annual: c.annual, billed: c.billed, effective_date: c.effective_date, ended_on: c.ended_on }))} />}
      <dl className="facts"><div><dt>Status</dt><dd>{status}</dd></div><div><dt>Policy term</dt><dd>{niceDate(p.start_date)}</dd><small>to {niceDate(p.cancelled_on ?? p.end_date)}</small></div><div><dt>Annual premium</dt><dd>{usd(annual)}</dd></div>
        <div><dt>{v.balance < 0 ? "Refund due" : "Balance due"}</dt><dd>{money(Math.abs(v.balance))}</dd><small><Link href="/cover/billing">View billing</Link></small></div></dl>
      {renewing && <p className="note plain">This policy expires {niceDate(p.end_date)}. <Link href="/cover/renewal">Renew it</Link> to stay insured without a gap.</p>}
      {paid && active && <section className="nextup"><h2>Next</h2><ul className="links">
        <Row href={`/policies/${p.id}/certificate`} title="Issue a certificate" text="Proof of insurance for a landlord, lender or client" />
        {v.coverages.some((c) => c.product === "auto" && !c.ended_on) && <Row href={`/policies/${p.id}/cards`} title="Print auto ID cards" text="One to keep in each covered vehicle" />}
        <Row href="/cover/billing" title="Read the statement" text="Each charge, with its rate and days" /></ul></section>}
      <section><h2>Coverage</h2><Coverages v={v} /></section>
      <div className="todo">
        {active && <section><h2>Change policy</h2><ul className="links">
          <Row href={`/policies/${p.id}/add`} title="Add coverage" text="Prorated to the end of the term" />
          <Row href={`/policies/${p.id}/change`} title="Change limits" text="Increase, reduce or remove a coverage" />
          {!p.renews && <Row href={`/policies/${p.id}/start-date`} title="Correct effective date" text="If a coverage has the wrong start date" />}
          <Row href={`/policies/${p.id}/cancel`} title="Cancel policy" text={next ? "The renewal is canceled too" : "Unearned premium is refunded"} /></ul></section>}
        <section><h2>Documents</h2><ul className="links">
          <Row href={`/policies/${p.id}/certificate`} title="Certificate of insurance" text="Issue to a landlord, lender or client" />
          {active && v.coverages.some((c) => c.product === "auto" && !c.ended_on) && <Row href={`/policies/${p.id}/cards`} title="Auto ID cards" text="Proof of insurance to keep in each covered vehicle" />}
          <Row href="/cover/changes" title="Policy history" text="Every change, with its date and author" /></ul></section>
        <section className="onlyphone"><h2>Account</h2><ul className="links">
          {active && <Row href="/cover/renewal" title="Renewal" text="Renewal date and next premium" />}
          <Row href="/cover/quotes" title="Quotes" text="Saved and past quotes" />
          <Row href="/cover/ai" title="Assistants" text="Connect an AI assistant to this policy" />
          <Row href="/contact" title="Contact" text="Send a message to staff" /></ul></section>
        {agent && <section><h2>Broker</h2><ul className="links"><li><a href={`mailto:${agent.email}`}><span><b>{agent.name}</b><small>Broker, {agent.broker}</small></span><span aria-hidden="true">→</span></a></li></ul></section>}</div>
      {old.length > 0 && <section><h2>{next ? "Other policies" : "Previous policies"}</h2><ul className="links">{old.map((x) => <Row key={x.id} href={`/cover/billing?policy=${x.id}`} title={x.number} text={`${x.status === "cancelled" ? "Canceled" : x === next ? "Renewal, starts" : "Ended"} ${niceDate(x === next ? x.start_date : x.cancelled_on ?? x.end_date)}${x.balance ? `, ${x.balance < 0 ? "refund" : "balance"} due ${money(Math.abs(x.balance))}` : ""}`} />)}</ul></section>}
    </Portal></>
  );
}
