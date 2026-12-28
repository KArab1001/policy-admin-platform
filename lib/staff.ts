import { randomBytes, scryptSync } from "node:crypto";
import { query, tx, type Q } from "./db.ts";
import { note } from "./audit.ts";
import { id, must, now } from "./services.ts";
import { same, sign } from "./share.ts";

/** What each kind of staff may do. A visitor can look at everything and change nothing. */
export const ROLES = {
  owner: { label: "Owner", does: "Everything, including people and state rules", may: ["cover", "bill", "money", "prices", "rules", "messages", "people"] },
  underwriter: { label: "Underwriter", does: "Quotes, policies and claims", may: ["cover", "bill", "prices", "messages"] },
  finance: { label: "Finance", does: "Bills, refunds and payment checks", may: ["bill", "money", "messages"] },
  visitor: { label: "Visitor", does: "Look, but not change", may: [] },
} as const;
export type StaffRole = keyof typeof ROLES;
export type Job = (typeof ROLES)["owner"]["may"][number];
export type Staff = { id: string; name: string; email: string; role: StaffRole; pin: string };
export const VISITOR: Staff = { id: "visitor", name: "Visitor", email: "", role: "visitor", pin: "" };
export const may = (s: Pick<Staff, "role">, job: Job) => (ROLES[s.role].may as readonly string[]).includes(job);
export const refusal = (s: Pick<Staff, "role">) => (s.role === "visitor" ? "You're looking around, so nothing was changed. Log in as staff to make changes." : `Your role is ${ROLES[s.role].label.toLowerCase()}, which can't do that. Ask the owner.`);
const isRole = (r: string): r is Exclude<StaffRole, "owner" | "visitor"> => r === "underwriter" || r === "finance";

const hash = (password: string, salt = randomBytes(16).toString("base64url")) => `${salt}.${scryptSync(password, salt, 32).toString("base64url")}`;
const fits = (password: string, stored: string) => same(hash(password, stored.split(".")[0]), stored);
/** The owner's password lives in the settings, never in the database. Too short counts as not set, so a weak one can't open the door. */
const ownerPassword = () => { const p = process.env.STAFF_PASSWORD ?? ""; return p.length >= 12 ? p : null; };
export const ownerEmail = () => (process.env.STAFF_EMAIL || "owner@example.com").toLowerCase();
export const staffReady = () => ownerPassword() !== null;
/** Changes when the password does, so old sign-ins stop working. */
const pinOf = (r: { password_hash: string | null }) => { const s = r.password_hash ?? ownerPassword(); return s ? sign("pin:" + s).slice(0, 24) : null; };

/** True once someone has tried too often. Keys are scrambled and dropped after a day. */
export async function tooMany(what: string, max: number, minutes: number) {
  const key = sign("try:" + what), ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
  await query("delete from tries where at<$1", [ago(1440)]);
  await query("insert into tries (key,at) values ($1,$2)", [key, now()]);
  const [n] = await query<{ n: number }>("select count(*)::int as n from tries where key=$1 and at>$2", [key, ago(minutes)]);
  return n.n > max;
}

export async function signInStaff(email: string, password: string, from: string): Promise<{ id: string; pin: string }> {
  email = email.trim().toLowerCase();
  must(!(await tooMany(`staff:${email}:${from}`, 5, 15)), "Too many tries. Wait 15 minutes, then try again.");
  const set = ownerPassword();
  if (email === ownerEmail()) {
    must(set, "Staff login isn't switched on yet. It needs an owner password in the settings.");
    must(same(sign(password), sign(set)), "That email and password don't match.");
    await query("insert into staff (id,name,email,role,password_hash,created_at) values ('stf_owner','Owner',$1,'owner',null,$2) on conflict do nothing", [email, now()]);
    return { id: "stf_owner", pin: pinOf({ password_hash: null })! };
  }
  const [r] = await query("select * from staff where email=$1 and removed_at is null and password_hash is not null", [email]);
  // Does the same work for an unknown email, so timing doesn't give away who has an account.
  const good = fits(password, r?.password_hash ?? hash("nobody"));
  must(r && good, "That email and password don't match.");
  return { id: r.id, pin: pinOf(r as any)! };
}
export async function getStaff(staffId: string, pin: string): Promise<Staff | null> {
  const [r] = await query("select * from staff where id=$1 and removed_at is null", [staffId]), now = r && pinOf(r as any);
  return now && same(now, pin) ? { id: r.id, name: r.name, email: r.email, role: r.role, pin: now } : null;
}
export const listStaff = () => query<{ id: string; name: string; email: string; role: StaffRole }>("select id,name,email,role from staff where removed_at is null order by created_at, id");

/** Makes an account and returns its password, which is shown once. */
export async function addStaff(i: { name: string; email: string; role: string }, actor: string): Promise<string> {
  const name = i.name.trim().slice(0, 60), email = i.email.trim().toLowerCase();
  must(name, "Add their name.");
  must(/^\S+@\S+\.\S+$/.test(email), "That email doesn't look right.");
  must(isRole(i.role), "Choose a role.");
  must(email !== ownerEmail(), "That email is the owner's.");
  const password = randomBytes(12).toString("base64url");
  await tx(async (q) => {
    must(!(await q("select 1 from staff where email=$1 and removed_at is null", [email])).length, "That person already has an account.");
    await q("insert into staff (id,name,email,role,password_hash,created_at) values ($1,$2,$3,$4,$5,$6)", [id("stf"), name, email, i.role, hash(password), now()]);
    await note(null, "Staff account added", `${name}, ${ROLES[i.role as StaffRole].label.toLowerCase()}.`, actor, q);
  });
  return password;
}
async function change(staffId: string, q: Q) {
  const [r] = await q("select * from staff where id=$1 and removed_at is null and role<>'owner' for update", [staffId]);
  must(r, "That account can't be changed here.");
  return r;
}
export const setRole = (staffId: string, role: string, actor: string) => tx(async (q) => {
  must(isRole(role), "Choose a role.");
  const r = await change(staffId, q);
  must(r.role !== role, "They already have that role.");
  await q("update staff set role=$1 where id=$2", [role, staffId]);
  await note(null, "Staff role changed", `${r.name}: ${ROLES[r.role as StaffRole].label.toLowerCase()} changed to ${ROLES[role].label.toLowerCase()}.`, actor, q);
});
export const removeStaff = (staffId: string, actor: string) => tx(async (q) => {
  const r = await change(staffId, q);
  await q("update staff set removed_at=$1 where id=$2", [now(), staffId]);
  await note(null, "Staff account switched off", `${r.name}.`, actor, q);
});
