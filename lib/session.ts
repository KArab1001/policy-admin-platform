import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query, type Row } from "./db";
import { getBrokerUser, type BrokerUser } from "./sales";

type Stored = { role: "holder"; id: string } | { role: "broker"; id: string } | { role: "admin" };
export type Me = { role: "holder"; customer: Row } | { role: "broker"; user: BrokerUser } | { role: "admin" };
const COOKIE = "poise_session";
const secret = () => {
  const s = process.env.APP_SECRET || process.env.DATABASE_URL;
  if (!s && process.env.VERCEL) throw new Error("Set APP_SECRET.");
  return s || "local-dev-only";
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export async function setSession(s: Stored) {
  const v = Buffer.from(JSON.stringify(s)).toString("base64url");
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export const clearSession = async () => (await cookies()).delete(COOKIE);

export async function getMe(): Promise<Me | null> {
  const [v, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!v || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const s: Stored = JSON.parse(Buffer.from(v, "base64url").toString());
  if (s.role === "admin") return { role: "admin" };
  // The account is read again every time, so a removed person or changed role takes effect at once.
  if (s.role === "broker") { const user = await getBrokerUser(s.id); return user && { role: "broker", user }; }
  const [customer] = await query("select * from customers where id=$1", [s.id]);
  return customer ? { role: "holder", customer } : null;
}
export async function requireMe(): Promise<Me> { return (await getMe()) ?? redirect("/signin"); }
export async function requireHolder() { const me = await getMe(); return me?.role === "holder" ? me : redirect("/signin"); }
export async function requireBroker() { const me = await getMe(); return me?.role === "broker" ? me : redirect("/signin?as=broker"); }
export async function requireAdmin() { const me = await getMe(); return me?.role === "admin" ? me : redirect("/signin?as=admin"); }

export const home = (me: Me) => (me.role === "holder" ? "/cover" : me.role === "broker" ? "/broker" : "/admin");
export const actor = (me: Me) => (me.role === "holder" ? "Customer" : me.role === "broker" ? me.user.name : "Admin");
/** Customers see themselves. Agents see their own clients. Owners and assistants see the whole brokerage. */
export const canSee = (me: Me, c: { id: string; broker_id: string | null; agent_id: string | null }) =>
  me.role === "admin" || (me.role === "holder" ? me.customer.id === c.id : me.user.broker_id === c.broker_id && (me.user.role !== "agent" || me.user.id === c.agent_id));
/** Assistants can prepare quotes, but can't send them or change a policy. */
export const canChange = (me: Me) => me.role !== "broker" || me.user.role !== "assistant";
