import Link from "next/link";
import { signOut } from "@/app/actions";
import { Brand, Legal } from "./brand";
import { LookOnly } from "./ui";
import { ROLES } from "@/lib/staff";
import { visiting, type Me } from "@/lib/session";

const NAV = {
  holder: [["Cover", "/cover"], ["Money", "/cover/billing"], ["Claims", "/cover/claims"], ["Help", "/help"]],
  broker: [["Clients", "/broker"], ["New quote", "/broker/new"], ["Can I sell this?", "/broker/sell"], ["Team", "/broker/team"], ["Help", "/help"]],
  admin: [["Dashboard", "/admin/dashboard"], ["Customers", "/admin"], ["To check", "/admin/checks"], ["Claims", "/admin/claims"], ["Money check", "/admin/money"], ["Activity", "/admin/activity"], ["Products", "/admin/products"], ["Compliance", "/admin/compliance"], ["Integrations", "/admin/integrations"], ["People", "/admin/people"], ["Help", "/help"]],
} as const;

export function Notices({ n }: { n?: { ok?: string; error?: string } }) {
  return <>{n?.ok && <p className="note ok" role="status">{n.ok}</p>}{n?.error && <p className="note bad" role="alert">{n.error}</p>}</>;
}
export function Portal({ me, at, notice, children }: { me: Me; at: string; notice?: { ok?: string; error?: string }; children: React.ReactNode }) {
  // Documents, quotes and the rest sit under Cover.
  const here = me.role === "holder" && !NAV.holder.some(([, h]) => h === at) ? "/cover" : at;
  return (
    <div className={`portal ${me.role}`}>
      <header className="side">
        <Brand tag={me.role === "holder" ? "" : me.role === "broker" ? "for brokers" : "admin"} />
        <nav aria-label="Main">{NAV[me.role].map(([t, h]) => <Link key={h} href={h} aria-current={h === here ? "page" : undefined}>{t}</Link>)}</nav>
        <div className="who">{me.role === "holder" ? <span>{me.customer.business}</span> : me.role === "broker" ? <span title={me.user.broker}>{me.user.name}, {me.user.role}</span> : <span>{me.staff.name}{me.staff.name !== ROLES[me.staff.role].label && `, ${ROLES[me.staff.role].label.toLowerCase()}`}</span>}
          <small className="demo">Unofficial trial demo</small><form action={signOut}><button className="link">Sign out</button></form></div>
      </header>
      <main>{visiting(me) && <p className="note ok">You're looking around. You can see everything, but buttons that change things are off. <Link href="/signin?as=admin">Log in as staff</Link></p>}<Notices n={notice} /><LookOnly on={visiting(me)}>{children}</LookOnly><Legal /></main>
    </div>
  );
}
export function Head({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return <div className="head"><div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>{children && <div className="acts">{children}</div>}</div>;
}
export function Table({ cols, rows, empty }: { cols: [string, ("r" | "")?][]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="sub">{empty}</p>;
  return <div className="scroll"><table><thead><tr>{cols.map(([c, a]) => <th key={c} scope="col" className={a}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((x, j) => (j === 0 ? <th key={j} scope="row">{x}</th> : <td key={j} className={cols[j][1]} data-h={cols[j][0]}>{x}</td>))}</tr>)}</tbody></table></div>;
}
