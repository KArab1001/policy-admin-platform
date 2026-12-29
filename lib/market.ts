import { query, type Q, type Row } from "./db.ts";
import { PRODUCTS, isDate, niceDate, type ProductKey } from "./pricing.ts";
import { STATES, allowed, type CoverKey } from "./quote.ts";
import { UserError, id, must, now, today } from "./services.ts";
import { note } from "./audit.ts";

export type Status = "yes" | "review" | "no";
export type Seller = { id: string; name: string };
export type Check = { ok: boolean; what: string; why: string };
export const isState = (s: unknown): s is keyof typeof STATES => typeof s === "string" && Object.hasOwn(STATES, s);
/** Addresses are saved as "street, city, CA 94607". */
export const stateOf = (address?: string | null) => address?.match(/, ([A-Z]{2}) \d{5}$/)?.[1] ?? null;

export const rules = (q: Q = query) => q<{ state: string; product: ProductKey; status: Status }>("select * from state_rules");
export const licenses = () => query("select l.*, u.name, b.name as broker from licenses l join broker_users u on u.id=l.user_id join brokers b on b.id=u.broker_id order by b.name, u.name, l.state");
/** Covers we can't sell in a state today, so the form can say so before anyone picks one. */
export async function blockedIn(state?: string | null): Promise<CoverKey[]> {
  return state ? allowed((await rules()).filter((r) => r.state === state && r.status !== "yes").map((r) => r.product)) : [];
}

/** The three things that must all be true before a sale: the insurer, the person and the cover are allowed in that state. */
export async function checkSale(state: string, covers: CoverKey[], seller?: Seller): Promise<Check[]> {
  const place = isState(state) ? STATES[state] : state, here = (await rules()).filter((r) => r.state === state), open = here.some((r) => r.status === "yes");
  const out: Check[] = [{ ok: open, what: `Corgi is approved in ${place}`, why: open ? "Approved." : `We aren't approved to sell in ${place} yet.` }];
  if (seller) {
    const [l] = await query("select expires_on from licenses where user_id=$1 and state=$2", [seller.id, state]), ok = Boolean(l && l.expires_on >= today());
    out.push({ ok, what: `${seller.name} is licensed in ${place}`, why: ok ? `Valid until ${niceDate(l.expires_on)}.` : l ? `${seller.name}'s ${place} license expired on ${niceDate(l.expires_on)}.` : `${seller.name} has no ${place} license on file.` });
  }
  for (const c of covers) {
    const s = here.find((r) => r.product === c)?.status ?? "no", name = PRODUCTS[c].label;
    out.push({ ok: s === "yes", what: `${name} is approved in ${place}`, why: s === "yes" ? "Approved." : s === "review" ? `${place} is still reviewing ${name}.` : `${name} isn't approved in ${place}.` });
  }
  return out;
}
/** Stops the sale and keeps a record of it. An unknown state is let through, because older sample customers have no address. */
export async function mustBeAllowed(state: string | null | undefined, covers: CoverKey[], who: { business: string; actor: string; seller?: Seller }) {
  if (!state) return;
  const no = (await checkSale(state, covers, who.seller)).find((c) => !c.ok);
  if (!no) return;
  await note(who.business, STOPPED, no.why, who.actor);
  throw new UserError(no.why);
}
export const STOPPED = "Sale stopped";
export const stopped = () => query("select * from audit where title=$1 order by seq desc limit 20", [STOPPED]);

const WORD: Record<Status, string> = { yes: "Approved", review: "In review", no: "Not approved" };
export async function setRule(state: string, product: string, status: string, actor = "Admin") {
  must(isState(state) && Object.hasOwn(PRODUCTS, product) && Object.hasOwn(WORD, status), "Choose a state, a cover and a status.");
  const [was] = await query("select status from state_rules where state=$1 and product=$2", [state, product]);
  must(was?.status !== status, "It's already set to that.");
  await query("insert into state_rules values ($1,$2,$3) on conflict (state,product) do update set status=excluded.status", [state, product, status]);
  await note(null, "State rule changed", `${PRODUCTS[product as ProductKey].label} in ${STATES[state]}: ${was ? WORD[was.status as Status] : "Not approved"} changed to ${WORD[status as Status]}.`, actor);
}
export async function setLicense(userId: string, state: string, expires: string, actor = "Admin") {
  const [u] = await query("select name from broker_users where id=$1", [userId]);
  must(u && isState(state), "Choose a person and a state.");
  must(isDate(expires), "Choose the day the license runs out.");
  const [was] = await query<Row>("select expires_on from licenses where user_id=$1 and state=$2", [userId, state]);
  await query("insert into licenses values ($1,$2,$3,$4,$5) on conflict (user_id,state) do update set expires_on=excluded.expires_on", [id("lic"), userId, state, expires, now()]);
  await note(null, "License updated", `${u.name}, ${STATES[state]}: ${was ? `${niceDate(was.expires_on)} changed to ${niceDate(expires)}` : `added, valid until ${niceDate(expires)}`}.`, actor);
}
