import Link from "next/link";
import { signOut } from "@/app/actions";
import type { Session } from "@/lib/session";

export function Shell({ me, name, notice, children }: { me: Session; name?: string; notice?: { ok?: string; error?: string }; children: React.ReactNode }) {
  const broker = me.role === "broker";
  return (
    <div className={broker ? "app broker" : "app holder"}>
      <header className="bar">
        <Link href={broker ? "/broker" : "/studio"} className="logo">Poise</Link>
        <nav>
          {broker && <><Link href="/broker">Policies</Link><Link href="/operations">Operations</Link><Link href="/integrations">Integrations</Link></>}
          <span className="who">{broker ? "Broker" : name}</span>
          <form action={signOut}><button className="link">Switch role</button></form>
        </nav>
      </header>
      <main>
        {notice?.ok && <p className="note ok" role="status">{notice.ok}</p>}
        {notice?.error && <p className="note bad" role="alert">{notice.error}</p>}
        {children}
      </main>
    </div>
  );
}
export function Balance({ cents, big }: { cents: number; big?: boolean }) {
  const label = cents > 0 ? "Due" : cents < 0 ? "Refund due" : "Nothing owed";
  const v = "$" + (Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
  return <span className={`bal ${cents > 0 ? "due" : cents < 0 ? "back" : "clear"} ${big ? "big" : ""}`}><small>{label}</small>{cents !== 0 && <b>{v}</b>}</span>;
}
