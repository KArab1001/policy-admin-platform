import { Fragment } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { Brand, Legal } from "./brand";
import { Command } from "./command";
import { SideMenu } from "./side-menu";
import { LookOnly } from "./ui";
import { today } from "@/lib/services";
import { ROLES } from "@/lib/staff";
import { visiting, type Me } from "@/lib/session";

const NAV = {
  holder: [["", [["Policy", "/cover"], ["Billing", "/cover/billing"], ["Claims", "/cover/claims"], ["Documents", "/cover/documents"]]],
    ["Account", [["Renewal", "/cover/renewal"], ["Quotes", "/cover/quotes"], ["History", "/cover/changes"], ["Assistants", "/cover/ai"]]],
    ["Support", [["Help", "/help"], ["Contact", "/contact"]]]],
  broker: [["", [["Clients", "/broker"], ["Commission", "/broker/commission"], ["Eligibility", "/broker/sell"], ["Team", "/broker/team"], ["Help", "/help"]]]],
  admin: [["", [["Dashboard", "/admin/dashboard"]]],
    ["Operations", [["Customers", "/admin"], ["Reviews", "/admin/checks"], ["Claims", "/admin/claims"], ["Reconciliation", "/admin/money"]]],
    ["Configuration", [["Products", "/admin/products"], ["Compliance", "/admin/compliance"], ["Integrations", "/admin/integrations"]]],
    ["Administration", [["People", "/admin/people"], ["Activity", "/admin/activity"], ["Help", "/help"]]]],
} as const;

const WORDS: Record<string, string> = { "/cover": "coverage home", "/cover/billing": "statement pay payment charge refund balance invoice", "/cover/claims": "loss damage report accident theft", "/cover/documents": "certificate cards proof", "/cover/renewal": "renew next year expires", "/cover/quotes": "price", "/cover/changes": "history events", "/cover/ai": "claude chatgpt connect", "/contact": "message email complaint", "/help": "question guide how", "/broker": "book customers", "/broker/sell": "states appetite", "/admin/money": "payments refunds ledger", "/admin/checks": "underwriting referral", "/admin/products": "rates price", "/admin": "customers brokers funnel", "/admin/compliance": "states law" };
const ADD = { holder: [], broker: [{ name: "Add client", to: "/broker/new", kind: "Action", more: "new quote" }, { name: "Invite client", to: "/broker/invite", kind: "Action", more: "send link" }], admin: [] };
const HINT = { holder: "Try “certificate” or “refund on Mar 3”", broker: "Client, policy number or page", admin: "Customer, policy number or page" };

/** A phone has room for five along the bottom. The other pages are listed under Policy there. */
const TABS = ["Policy", "Billing", "Claims", "Documents", "Help"];

export function Notices({ n }: { n?: { ok?: string; error?: string } }) {
  return <>{n?.ok && <p className="note ok" role="status">{n.ok}</p>}{n?.error && <p className="note bad" role="alert">{n.error}</p>}</>;
}
export function Portal({ me, at, notice, children }: { me: Me; at: string; notice?: { ok?: string; error?: string }; children: React.ReactNode }) {
  // Changes to a policy sit under Policy.
  const here = me.role === "holder" && !NAV.holder.some(([, items]) => items.some(([, h]) => h === at)) ? "/cover" : at;
  const more = NAV.holder.some(([, items]) => items.some(([t, h]) => h === here && !TABS.includes(t)));
  const pages = NAV[me.role].map(([group, items]) => <Fragment key={group}>{group && <h2>{group}</h2>}{items.filter(([, h]) => h !== "/broker/commission" || (me.role === "broker" && me.user.role !== "assistant")).map(([t, h]) => <Link key={h} href={h} aria-current={h === here ? "page" : undefined} className={me.role !== "holder" ? undefined : !TABS.includes(t) ? "more" : h === "/cover" && more ? "within" : undefined}>{t}</Link>)}</Fragment>);
  const find = [...ADD[me.role], ...NAV[me.role].flatMap(([, items]) => items.map(([t, h]) => ({ name: t as string, to: h as string, kind: "Page", more: WORDS[h] }))).filter((x) => x.to !== "/broker/commission" || (me.role === "broker" && me.user.role !== "assistant"))];
  return (
    <div className={`portal ${me.role}`}>
      <header className="side">
        <Brand tag={me.role === "holder" ? "" : me.role === "broker" ? "Broker" : "Admin"} />
        <Command pages={find} hint={HINT[me.role]} today={today()} />
        {me.role === "admin" ? <SideMenu>{pages}</SideMenu> : <nav aria-label="Main">{pages}</nav>}
        <div className="who">{me.role === "holder" ? <span>{me.customer.business}</span> : me.role === "broker" ? <span title={me.user.broker}>{me.user.name}, {me.user.role}</span> : <span>{me.staff.name}{me.staff.name !== ROLES[me.staff.role].label && `, ${ROLES[me.staff.role].label.toLowerCase()}`}</span>}
          <small className="demo">Unofficial trial demo</small><form action={signOut}><button className="link">Logout</button></form></div>
      </header>
      <main>{visiting(me) && <p className="note plain">Read-only access. Changes are disabled. <Link href="/signin?as=admin">Log in as staff</Link></p>}<Notices n={notice} /><LookOnly on={visiting(me)}>{children}</LookOnly>{me.role === "holder" && <Legal />}</main>
    </div>
  );
}
export function Head({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return <div className="head"><div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>{children && <div className="acts">{children}</div>}</div>;
}
export function Table({ cols, rows, empty }: { cols: [string, ("r" | "detail" | "")?][]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return <div className="scroll"><table><thead><tr>{cols.map(([c, a]) => <th key={c} scope="col" className={a === "r" ? a : undefined}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((x, j) => (j === 0 ? <th key={j} scope="row">{x}</th> : <td key={j} className={cols[j][1] || undefined} data-h={cols[j][0]}>{x}</td>))}</tr>)}</tbody></table></div>;
}
