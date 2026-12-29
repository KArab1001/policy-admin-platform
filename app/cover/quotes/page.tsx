import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { QuoteCards } from "@/components/quote-cards";
import { requireHolder } from "@/lib/session";
import { Go } from "@/components/ui";
import { requote } from "@/app/actions";
import { listPolicies } from "@/lib/services";
import { quotesFor } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Quotes({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireHolder(), list = await quotesFor(me.customer.id), open = list.filter((q) => q.status === "open"), live = (await listPolicies(me.customer.id)).find((p) => p.status === "active");
  return <Portal me={me} at="/cover/quotes" notice={await searchParams}>
    <Head title="Quotes" sub={open.length > 1 ? "Buying one closes the others." : open.length ? "The policy is issued once payment clears." : "No open quotes."} />
    {open.length ? <QuoteCards quotes={open} me={me} /> : <section className="sheeted">{live ? <>New coverage is added to the policy, not quoted separately. <Link href={`/policies/${live.id}/add`}>Add coverage</Link></> : <form action={requote}><Go>Quote</Go></form>}</section>}</Portal>;
}
