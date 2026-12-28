import Link from "next/link";
import { Head, Portal } from "@/components/portal";
import { QuoteCards } from "@/components/quote-cards";
import { requireHolder } from "@/lib/session";
import { quotesFor } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Quotes({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireHolder(), list = await quotesFor(me.customer.id), open = list.filter((q) => q.status === "open");
  return <Portal me={me} at="/cover/quotes" notice={await searchParams}>
    <Head title={open.length === 0 ? "No open quotes" : open.length === 1 ? "Your quote" : `You have ${open.length} quotes to choose from`} sub={open.length > 1 ? "They all cover the same business, so you only need one. Paying for one closes the others." : open.length ? "Your answers are saved. When you pay, this becomes your policy." : undefined} />
    {open.length ? <QuoteCards quotes={open} me={me} /> : <p>{list.some((q) => q.status === "bought") ? <>You've already bought your cover. <Link href="/cover">See what's covered</Link></> : <Link href="/">Get a quote</Link>}</p>}</Portal>;
}
