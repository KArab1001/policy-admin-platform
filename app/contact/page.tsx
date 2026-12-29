import { contact } from "../actions";
import { Notices } from "@/components/portal";
import { Site } from "@/components/site";
import { Go } from "@/components/ui";
import { TOPICS } from "@/lib/desk";
export const metadata = { title: "Contact: Corgi (unofficial trial demo)" };
export default async function Contact({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams, about = TOPICS.includes(sp.about) ? sp.about : "";
  return <Site><div className="doc one"><article><h1>Contact</h1><p className="sub">Messages go to staff. This is a demo, so replies aren't guaranteed. In an emergency, call 911.</p><Notices n={sp} />
    {!sp.ok && <form action={contact} className="stack"><label>Your email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
      <label>Subject<select name="topic" required defaultValue={about}><option value="" disabled>Select</option>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Message<textarea name="body" required minLength={5} maxLength={2000} rows={6} /></label><Go>Send</Go></form>}
</article></div></Site>;
}
