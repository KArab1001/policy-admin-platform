import Link from "next/link";
import { signIn } from "../actions";
import { Go } from "@/components/ui";
import { ensureSample } from "@/lib/sales";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
const TEXT = {
  customer: ["Welcome back", "See your cover, and understand every charge, payment and refund."],
  broker: ["Broker portal", "Issue policies, change cover during the year, or cancel it."],
  admin: ["Admin portal", "See who's buying, and where you lose the rest."],
};
export default async function SignIn({ searchParams }: { searchParams: Promise<{ as?: string; error?: string }> }) {
  await ensureSample();
  const { as: asked, error } = await searchParams;
  const as = asked === "broker" || asked === "admin" ? asked : "customer", broker = as === "broker";
  const people = as === "admin" ? [] : broker ? await query("select u.email, u.name, u.role, b.name as place from broker_users u join brokers b on b.id=u.broker_id order by u.created_at, u.id")
    : await query("select email, owner as name, business as place from customers where email in ('amara@example.com','rosalind@example.com','ines@example.com') order by created_at");
  return (
    <div className="gate">
      <header className="top"><Link href="/" className="brand">Corgi</Link><nav className="pills" aria-label="Account">{as !== "customer" && <Link href="/signin">Customers</Link>}{!broker && <Link href="/signin?as=broker">For brokers</Link>}{as !== "admin" && <Link href="/signin?as=admin">Admin</Link>}</nav></header>
      <main><div className="door"><div><h1>{TEXT[as][0]}</h1><p className="sub">{TEXT[as][1]}</p>{as === "customer" && <p className="sub">Are you a broker? <Link href="/signin?as=broker">Yes, I'm a broker</Link></p>}{broker && <p className="sub">Not a broker here yet? <Link href="/brokers">See how it works</Link></p>}</div>
        {error && <p className="note bad" role="alert">{error}</p>}
        {as === "admin" ? <form action={signIn} className="stack"><input type="hidden" name="as" value="admin" /><Go>Open the admin portal</Go></form> : <>
          <form action={signIn} className="stack"><input type="hidden" name="as" value={as} /><label>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label><Go>Continue with email</Go></form>
          <div className="people"><h2>Or use a sample account</h2>{people.map((p) => <form action={signIn} key={p.email}><input type="hidden" name="as" value={as} /><input type="hidden" name="email" value={p.email} /><button><b>{p.name}</b><span>{p.place}{p.role ? `, ${p.role}` : ""}</span></button></form>)}</div></>}
        <p className="fine">This is an unofficial demo for the Corgi work trial. The accounts are made up, so there's no password.{as === "customer" && <> New here? <Link href="/get-started">Get a quote</Link></>}</p></div>
        <img src="/scene.webp" alt="" width="1740" height="810" /></main>
    </div>
  );
}
