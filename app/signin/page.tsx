import Link from "next/link";
import { signIn } from "../actions";
import { Brand, Legal } from "@/components/brand";
import { staffReady } from "@/lib/staff";
import { Photo } from "@/components/photo";
import { Go } from "@/components/ui";
import { ensureSample } from "@/lib/sales";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
const TEXT = {
  customer: ["Welcome back", "Your cover, bills and claims."],
  broker: ["Broker portal", "Quote, issue, change, cancel."],
  admin: ["Staff login", "For the people who run it."],
};
export default async function SignIn({ searchParams }: { searchParams: Promise<{ as?: string; error?: string }> }) {
  await ensureSample();
  const { as: asked, error } = await searchParams;
  const as = asked === "broker" || asked === "admin" ? asked : "customer", broker = as === "broker";
  const people = as === "admin" ? [] : broker ? await query("select u.email, u.name, u.role, b.name as place from broker_users u join brokers b on b.id=u.broker_id order by u.created_at, u.id")
    : await query("select email, owner as name, business as place from customers where email in ('amara@example.com','rosalind@example.com','ines@example.com') order by created_at");
  return (
    <div className="gate">
      <header className="top"><Brand href="/" /><nav className="pills" aria-label="Account">{as !== "customer" && <Link href="/signin">Customers</Link>}{!broker && <Link href="/signin?as=broker">For brokers</Link>}</nav></header>
      <main><div className="door"><div><h1>{TEXT[as][0]}</h1><p className="sub">{TEXT[as][1]}</p>{as === "customer" && <p className="sub">Are you a broker? <Link href="/signin?as=broker">Yes, I'm a broker</Link></p>}{broker && <p className="sub">Not a broker here yet? <Link href="/brokers">See how it works</Link></p>}</div>
        {error && <p className="note bad" role="alert">{error}</p>}
        {as === "admin" ? <><form action={signIn} className="stack"><input type="hidden" name="as" value="admin" /><label>Email<input name="email" type="email" required autoComplete="username" /></label><label>Password<input name="password" type="password" required maxLength={200} autoComplete="current-password" /></label><Go>Log in</Go></form>{!staffReady() && <p className="note plain">Staff login isn't switched on yet. You can still look around.</p>}
          <div className="people"><h2>Reviewing this demo?</h2><form action={signIn}><input type="hidden" name="as" value="visitor" /><button><b>Look around the admin portal</b><span>See everything, change nothing. No password.</span></button></form></div></> : <>
          <form action={signIn} className="stack"><input type="hidden" name="as" value={as} /><label>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label><Go>Continue with email</Go></form>
          <div className="people"><h2>Or use a sample account</h2>{people.map((p) => <form action={signIn} key={p.email}><input type="hidden" name="as" value={as} /><input type="hidden" name="email" value={p.email} /><button><b>{p.name}</b><span>{p.place}{p.role ? `, ${p.role}` : ""}</span></button></form>)}</div></>}
        <p className="fine">{as !== "admin" && "Unofficial work trial demo. Made-up accounts, no password."}{as === "customer" && <> New here? <Link href="/get-started">Get an instant quote</Link></>}</p><Legal /></div>
        <Photo name={as === "broker" ? "cyber" : as === "admin" ? "Professional office" : "Retail shop"} w={1100} h={1240} decorative /></main>
    </div>
  );
}
