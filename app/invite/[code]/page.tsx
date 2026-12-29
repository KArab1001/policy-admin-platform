import Link from "next/link";
import { acceptInvite } from "@/app/actions";
import { Brand, Legal } from "@/components/brand";
import { Go } from "@/components/ui";
import { getBrokerUser, getQuote } from "@/lib/sales";
import { readInvite } from "@/lib/share";
export const dynamic = "force-dynamic";
export const metadata = { title: "Your quote: Corgi (unofficial trial demo)", referrer: "no-referrer" };
/** Where the link in a broker's email lands. It says who sent it before opening the account. */
export default async function Invitation({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code), id = readInvite(code), x = id ? await getQuote(id) : null, open = x?.status === "open";
  const from = open && x.agent_id ? await getBrokerUser(x.agent_id) : null;
  return <div className="login"><header className="top"><Brand href="/" /></header><main><div className="entry">
    {open ? <><div><h1>Quote for {x.business}</h1><p className="sub">{from ? `From ${from.name} at ${from.broker}.` : `Quote ${x.number}.`} {x.step >= 3 ? "Review the premium and terms, then buy the policy." : "Complete the details to get the annual premium."}</p></div>
      <form action={acceptInvite}><input type="hidden" name="code" value={code} /><Go>Continue</Go></form></>
      : <><div><h1>{x ? "This quote is closed" : "This link isn't valid"}</h1><p className="sub">{x ? "It was bought or replaced. Log in to see your policy." : "Ask your broker to send it again."}</p></div><Link className="btn" href="/signin">Login</Link></>}
    <p className="fine">Unofficial trial demo. Not real insurance.</p></div><Legal /></main></div>;
}
