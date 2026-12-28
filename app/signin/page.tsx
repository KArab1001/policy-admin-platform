import Link from "next/link";
import { signIn } from "../actions";
import { Go } from "@/components/ui";
import { ensureSample } from "@/lib/sales";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function SignIn({ searchParams }: { searchParams: Promise<{ as?: string; error?: string }> }) {
  await ensureSample();
  const { as = "customer", error } = await searchParams;
  const broker = as === "broker", admin = as === "admin";
  const people = admin ? [] : broker ? await query("select u.email, u.name, u.role, b.name as place from broker_users u join brokers b on b.id=u.broker_id order by u.created_at, u.id")
    : await query("select email, owner as name, business as place from customers where email in ('amara@example.com','rosalind@example.com','ines@example.com') order by created_at");
  return (
    <div className={`split ${broker ? "broker" : admin ? "admin" : ""}`}>
      <section className="panel"><Link href="/" className="brand">Poise{broker && <small>for brokers</small>}{admin && <small>admin</small>}</Link>
        <p className="line">{broker ? "Every client, quote and commission in one place" : admin ? "See who's buying, and where you lose the rest" : "Check your cover, fix a date or pay a bill"}</p></section>
      <main className="pane"><nav>{admin || broker ? <Link href="/">I want to insure my studio</Link> : <><Link href="/signin?as=broker">Brokers</Link><Link href="/">Get a quote</Link></>}</nav>
        <div className="ask"><div><h1>{broker ? "Broker sign in" : admin ? "Admin sign in" : "Sign in"}</h1><p className="sub">This is a demo with made-up accounts, so there's no password.</p></div>
          {error && <p className="note bad" role="alert">{error}</p>}
          {admin ? <form action={signIn}><input type="hidden" name="as" value="admin" /><Go>Open the admin portal</Go></form> : <>
            <form action={signIn} className="stack"><input type="hidden" name="as" value={as} /><label>{broker ? "Brokerage email" : "Work email"}<input name="email" type="email" required autoComplete="email" /></label><Go>Sign in</Go></form>
            <div className="people"><h2>Sample accounts</h2>{people.map((p) => <form action={signIn} key={p.email}><input type="hidden" name="as" value={as} /><input type="hidden" name="email" value={p.email} /><button><b>{p.name}</b><span>{p.place}{p.role ? `, ${p.role}` : ""}</span></button></form>)}</div></>}
          {!admin && <p className="fine">Work at Poise? <Link href="/signin?as=admin">Admin sign in</Link></p>}
        </div></main>
    </div>
  );
}
