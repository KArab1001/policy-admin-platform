import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Session = { role: "broker" } | { role: "holder"; customerId: string };
const secret = () => {
  const s = process.env.APP_SECRET || process.env.DATABASE_URL;
  if (!s && process.env.VERCEL) throw new Error("Set APP_SECRET.");
  return s || "local-dev-only";
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export async function setSession(s: Session) {
  const v = Buffer.from(JSON.stringify(s)).toString("base64url");
  (await cookies()).set("poise", `${v}.${sign(v)}`, { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function getSession(): Promise<Session | null> {
  const [v, sig] = ((await cookies()).get("poise")?.value ?? "").split(".");
  if (!v || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return JSON.parse(Buffer.from(v, "base64url").toString());
}
export async function requireBroker() {
  const s = await getSession();
  if (s?.role !== "broker") redirect("/");
  return s;
}
export async function requireAny() {
  const s = await getSession();
  if (!s) redirect("/");
  return s;
}
