import Link from "next/link";
import { invite } from "@/app/actions";
import { Head, Portal } from "@/components/portal";
import { Go } from "@/components/ui";
import { TRADES } from "@/lib/quote";
import { requireBroker } from "@/lib/session";
export const dynamic = "force-dynamic";
/** For a client who will answer the questions themselves. */
export default async function Invite({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireBroker();
  return <Portal me={me} at="/broker" notice={await searchParams}><Link className="up" href="/broker">Clients</Link>
    <Head title="Invite a client" sub="The client completes the quote and buys the policy. They stay on your client list." />
    <form action={invite} className="stack"><label>Business name<input name="business" required maxLength={80} /></label>
      <div className="two2"><label>Contact name<input name="owner" required maxLength={80} /></label><label>Contact email<input name="email" type="email" required maxLength={120} /></label></div>
      <label>Business type<select name="trade" required defaultValue=""><option value="" disabled>Select a type</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label><Go>Invite</Go></form></Portal>;
}
