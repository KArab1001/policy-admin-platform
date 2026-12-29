import { createHmac, timingSafeEqual } from "node:crypto";
/** One key signs sign-in cookies and certificate links. The prefix keeps one from ever passing as the other. */
const secret = () => {
  const s = process.env.APP_SECRET || process.env.DATABASE_URL;
  if (!s && process.env.VERCEL) throw new Error("Set APP_SECRET.");
  return s || "local-dev-only";
};
export const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");
export function same(a: string, b: string) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }

/** A link a landlord can open without an account. It names one policy and one holder, and can't be edited. */
export function certCode(policyId: string, holder: string) {
  const v = Buffer.from(JSON.stringify([policyId, holder])).toString("base64url");
  return `${v}.${sign("cert:" + v)}`;
}
export function readCode(code: string): { policyId: string; holder: string } | null {
  const [v, sig] = code.split(".");
  if (!v || !sig || !same(sig, sign("cert:" + v))) return null;
  const [policyId, holder] = JSON.parse(Buffer.from(v, "base64url").toString());
  return { policyId, holder };
}

/** The link in a broker's email to a client. It names one quote and stops working once that quote is bought or closed. */
export const inviteCode = (quoteId: string) => `${quoteId}.${sign("invite:" + quoteId)}`;
export function readInvite(code: string): string | null {
  const [id, sig] = code.split(".");
  return id && sig && same(sig, sign("invite:" + id)) ? id : null;
}
