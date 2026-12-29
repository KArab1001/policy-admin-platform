import Link from "next/link";
import { signIn } from "../actions";
import { Brand, Legal } from "@/components/brand";
import { staffReady } from "@/lib/staff";
import { Go } from "@/components/ui";
import { ensureSample } from "@/lib/sales";
import { query } from "@/lib/db";
import { getMe, place } from "@/lib/session";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
const TEXT = {
  customer: ["Customer login", "View your policy, billing and claims."],
  broker: ["Broker login", "For licensed brokers managing client policies."],
  admin: ["Staff login", "For underwriting and finance staff."],
};
export default async function SignIn({ searchParams }: { searchParams: Promise<{ as?: string; error?: string; to?: string }> }) {
  await ensureSample();
  const { as: asked, error, to } = await searchParams;
  if (to && !asked && (await getMe())?.role === "holder") redirect(place(to));
  const as = asked === "broker" || asked === "admin" ? asked : "customer", broker = as === "broker";
  const people = as === "admin" ? [] : broker ? await query("select u.email, u.name, u.role, b.name as place from broker_users u join brokers b on b.id=u.broker_id order by u.created_at, u.id")
    : await query("select email, owner as name, business as place from customers where email in ('amara@example.com','nia@example.com','rosalind@example.com','ines@example.com') order by created_at");
  return (
    <div className={`login beside2 ${as}`}>
      <header className="top"><Brand href="/" /></header>
      <main><div className="entry"><div><h1>{TEXT[as][0]}</h1><p className="sub">{TEXT[as][1]}</p></div>
        {error && <p className="note bad" role="alert">{error}</p>}
        {as === "admin" ? <><form action={signIn} className="stack"><input type="hidden" name="as" value="admin" /><label>Email<input name="email" type="email" required autoComplete="username" /></label><label>Password<input name="password" type="password" required maxLength={200} autoComplete="current-password" /></label><Go>Login</Go></form>{!staffReady() && <p className="note plain">Staff login isn't enabled.</p>}
          <div className="people"><h2>Demo access</h2><form action={signIn}><input type="hidden" name="as" value="visitor" /><button><b>Visitor</b><span>Read-only. No password.</span></button></form></div></> : <>
          <form action={signIn} className="stack"><input type="hidden" name="as" value={as} />{!broker && to && <input type="hidden" name="to" value={to} />}<label>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label><Go>Continue</Go></form>
          <div className="people"><h2>{broker ? "Sample broker accounts" : "Sample customer accounts"}</h2>{people.map((p) => <form action={signIn} key={p.email}><input type="hidden" name="as" value={as} />{!broker && to && <input type="hidden" name="to" value={to} />}<input type="hidden" name="email" value={p.email} /><button><b>{p.name}</b><span>{p.place}{p.role ? `, ${p.role}` : ""}</span></button></form>)}</div></>}
        <p className="fine">{as === "customer" ? <Link href="/signin?as=broker">Broker login</Link> : <Link href="/signin">Customer login</Link>}{as === "customer" && <Link href="/get-started">Get a quote</Link>}</p></div><Legal /></main>
      <div className="scene" aria-hidden="true"><img src="/film/voyage-rocket.webp" alt="" /></div>
    </div>
  );
}
