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
  const me = await requireHolder(), list = await quotesFor(me.customer.id), open = list.filter((q) => q.status === "open");
  return <Portal me={me} at="/cover/quotes" notice={await searchParams}>
    <Head title="Quotes" sub={open.length > 1 ? "Buying one closes the others." : open.length ? "The policy is issued once payment clears." : "No open quotes."} />
    {open.length ? <QuoteCards quotes={open} me={me} /> : <section className="sheeted">{(await listPolicies(me.customer.id)).some((p) => p.status === "active") ? <>Your policy is active. <Link href="/cover">View policy</Link></> : <form action={requote}><Go>Quote</Go></form>}</section>}</Portal>;
}
