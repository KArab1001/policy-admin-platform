import Link from "next/link";
import { contact } from "../actions";
import { Notices } from "@/components/portal";
import { Site } from "@/components/site";
import { Go } from "@/components/ui";
import { TOPICS } from "@/lib/desk";
export const metadata = { title: "Contact: Corgi (unofficial trial demo)" };
export default async function Contact({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams, about = TOPICS.includes(sp.about) ? sp.about : "";
  return <Site><div className="doc one"><article><h1>Talk to us</h1><p className="sub">Send a message and staff will see it. This is a demo, so nobody is on call.</p><Notices n={sp} />
    {!sp.ok && <form action={contact} className="stack"><label>Your email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
      <label>What's it about?<select name="topic" required defaultValue={about}><option value="" disabled>Choose one</option>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Your message<textarea name="body" required minLength={5} maxLength={2000} rows={6} /></label><Go>Send message</Go></form>}
    <section><h2>Quicker answers</h2><ul><li><Link href="/cover/claims">Report a claim</Link></li><li><Link href="/legal/refunds">How refunds work</Link></li><li><Link href="/insurance">What each cover pays for</Link></li></ul></section>
    <p className="note plain"><b>Someone hurt or in danger?</b> Call 911 first.</p></article></div></Site>;
}
