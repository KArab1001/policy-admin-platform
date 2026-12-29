import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { QuoteCards } from "@/components/quote-cards";
import { requireHolder } from "@/lib/session";
import { quotesFor } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Quotes({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireHolder(), list = await quotesFor(me.customer.id), open = list.filter((q) => q.status === "open");
  return <Portal me={me} at="/cover/quotes" notice={await searchParams}>
    <Head title={open.length === 0 ? "No open quotes" : open.length === 1 ? "Quote" : "Quotes"} sub={open.length > 1 ? "Buying one closes the others." : open.length ? "The policy is issued once payment clears." : undefined} />
    {open.length ? <QuoteCards quotes={open} me={me} /> : <p>{list.some((q) => q.status === "bought") ? <>Your policy is active. <Link href="/cover">View policy</Link></> : <Link href="/get-started">Get a quote</Link>}</p>}</Portal>;
}
