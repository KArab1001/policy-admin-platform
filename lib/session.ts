import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query, type Row } from "./db";
import { same, sign } from "./share";
import { VISITOR, getStaff, may, type Job, type Staff } from "./staff";
import { getBrokerUser, type BrokerUser } from "./sales";

type Stored = { role: "holder"; id: string } | { role: "broker"; id: string } | { role: "admin"; id: string; pin: string };
export type Me = { role: "holder"; customer: Row } | { role: "broker"; user: BrokerUser } | { role: "admin"; staff: Staff };
const COOKIE = "corgi_session";

export async function setSession(s: Stored) {
  const v = Buffer.from(JSON.stringify(s)).toString("base64url");
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), path: "/", maxAge: 60 * 60 * (s.role === "admin" ? 12 : 24 * 7) });
}
export const clearSession = async () => (await cookies()).delete(COOKIE);

export async function getMe(): Promise<Me | null> {
  const [v, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!v || !sig) return null;
  if (!same(sig, sign(v))) return null;
  const s: Stored = JSON.parse(Buffer.from(v, "base64url").toString());
  // Staff sign-ins from before passwords have no id, so they stop working here.
  if (s.role === "admin") { const staff = s.id === VISITOR.id ? VISITOR : s.id && s.pin ? await getStaff(s.id, s.pin) : null; return staff && { role: "admin", staff }; }
  // The account is read again every time, so a removed person or changed role takes effect at once.
  if (s.role === "broker") { const user = await getBrokerUser(s.id); return user && { role: "broker", user }; }
  const [customer] = await query("select * from customers where id=$1", [s.id]);
  return customer ? { role: "holder", customer } : null;
}
export async function requireMe(): Promise<Me> { return (await getMe()) ?? redirect("/signin"); }
/** Pages a customer can go straight to after logging in. */
export const PLACES: Record<string, string> = { claims: "/cover/claims", documents: "/cover/documents", billing: "/cover/billing", renewal: "/cover/renewal" };
export const place = (to: unknown) => (typeof to === "string" && Object.hasOwn(PLACES, to) ? PLACES[to] : "/cover");
export async function requireHolder() { const me = await getMe(); return me?.role === "holder" ? me : redirect("/signin"); }
export async function requireBroker() { const me = await getMe(); return me?.role === "broker" ? me : redirect("/signin?as=broker"); }
export async function requireAdmin() { const me = await getMe(); return me?.role === "admin" ? me : redirect("/signin?as=admin"); }

/** The menu item a customer's policies and quotes sit under. */
export const book = (me: Me) => (me.role === "holder" ? "/cover" : me.role === "broker" ? "/broker" : "/admin");
export const home = (me: Me) => (me.role === "holder" ? "/cover" : me.role === "broker" ? "/broker" : "/admin/dashboard");
export const actor = (me: Me) => (me.role === "holder" ? "Customer" : me.role === "broker" ? me.user.name : `${me.staff.name}, staff`);
/** Customers see themselves. Agents see their own clients. Owners and assistants see the whole brokerage. */
export const canSee = (me: Me, c: { id: string; broker_id: string | null; agent_id: string | null }) =>
  me.role === "admin" || (me.role === "holder" ? me.customer.id === c.id : me.user.broker_id === c.broker_id && (me.user.role !== "agent" || me.user.id === c.agent_id));
/** Assistants can prepare quotes, but can't send them or change a policy. Staff need a role that covers the job. */
export const canChange = (me: Me, job: Job = "cover") => (me.role === "admin" ? may(me.staff, job) : me.role !== "broker" || me.user.role !== "assistant");
export const visiting = (me: Me) => me.role === "admin" && me.staff.role === "visitor";
