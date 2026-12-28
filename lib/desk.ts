import { query } from "./db.ts";
import { note } from "./audit.ts";
import { id, must, now, today } from "./services.ts";
import { tooMany } from "./staff.ts";

export const TOPICS = ["My quote or policy", "A bill or refund", "A claim", "A complaint", "My data", "Something else"];
export async function sendMessage(i: { email: string; topic: string; body: string }, from: string) {
  const email = i.email.trim().slice(0, 200), body = i.body.trim();
  must(/^\S+@\S+\.\S+$/.test(email), "That email doesn't look right.");
  must(TOPICS.includes(i.topic), "Choose what it's about.");
  must(body.length >= 5 && body.length <= 2000, "Write between 5 and 2,000 characters.");
  must(!(await tooMany("message:" + from, 5, 60)), "You've sent several messages. Try again in an hour.");
  const number = "M-" + id("m").slice(2, 7).toUpperCase();
  await query("insert into messages (id,number,email,topic,body,created_at) values ($1,$2,$3,$4,$5,$6)", [id("msg"), number, email, i.topic, body, now()]);
  return number;
}
export const openMessages = () => query("select * from messages where answered_at is null order by case when topic='A complaint' then 0 else 1 end, created_at");
export async function answered(messageId: string, actor: string) {
  const [m] = await query("update messages set answered_at=$1, answered_by=$2 where id=$3 and answered_at is null returning number, topic", [now(), actor, messageId]);
  must(m, "That one is already done.");
  await note(null, "Message answered", `${m.number}, ${m.topic.toLowerCase()}.`, actor);
}

/** How often a page was opened each day. Only a tally: no person, device or address is kept. */
export const PAGES = { home: "Homepage", insurance: "Insurance", brokers: "Brokers", claims: "Claims help", start: "Quote form", help: "Help", q2: "Question 2", q3: "Question 3", q4: "Question 4", priced: "Saw a price" } as const;
export const isPage = (k: unknown): k is keyof typeof PAGES => typeof k === "string" && Object.hasOwn(PAGES, k);
export const tally = (what: keyof typeof PAGES | "started") => query("insert into tallies (day,what,n) values ($1,$2,1) on conflict (day,what) do update set n=tallies.n+1", [today(), what]);
export async function tallies(days = 28): Promise<Record<string, number>> {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  return Object.fromEntries((await query<{ what: string; n: number }>("select what, sum(n)::int as n from tallies where day>$1 group by what", [since])).map((r) => [r.what, r.n]));
}
