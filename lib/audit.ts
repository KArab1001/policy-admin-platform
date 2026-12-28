import { query, type Q } from "./db.ts";

/** For things that don't belong to one policy or quote, like a state rule or an AI key. */
export const note = (business: string | null, title: string, detail: string, actor: string, q: Q = query) =>
  q("insert into audit (business,title,detail,actor,created_at) values ($1,$2,$3,$4,$5)", [business, title, detail, actor, new Date().toISOString()]);

export const WHO = { all: "Everyone", customer: "Customers", broker: "Brokers", staff: "Staff", ai: "AI", system: "Automatic" } as const;
export type Who = keyof typeof WHO;
export const isWho = (k: unknown): k is Who => typeof k === "string" && Object.hasOwn(WHO, k);
export type Activity = { at: string; who: string; kind: Exclude<Who, "all">; title: string; detail: string; business: string | null; link: string | null };

const ALL = `select e.created_at, 1 as src, e.seq, e.actor, e.title, e.detail, c.business, c.owner, '/policies/' || p.id as link from events e join policies p on p.id=e.policy_id join customers c on c.id=p.customer_id
  union all select e.created_at, 2, e.seq, e.actor, e.title, 'Quote ' || q.number || '.', c.business, c.owner, '/admin/customers/' || c.id from quote_events e join quotes q on q.id=e.quote_id join customers c on c.id=q.customer_id
  union all select created_at, 3, seq, actor, title, detail, business, null, null from audit`;
const KIND = `case when actor='Customer' or actor=owner then 'customer' when actor like 'AI: %' then 'ai' when actor='Admin' or actor like '%, staff' then 'staff' when actor='Broker' or actor in (select name from broker_users) then 'broker' else 'system' end`;

/** Everything anyone did, newest first, from the same history each policy and quote already shows. */
export async function activity({ who = "all", find = "", limit = 50 }: { who?: Who; find?: string; limit?: number } = {}): Promise<Activity[]> {
  const like = `%${find.trim().replace(/[\\%_]/g, "\\$&")}%`;
  return query<Activity>(`select created_at as at, case when actor='Customer' and owner is not null then owner else actor end as who, kind, title, detail, business, link
    from (select x.*, ${KIND} as kind from (${ALL}) x) y
    where ($1='all' or kind=$1) and concat_ws(' ', business, owner, actor, title, detail) ilike $2 order by created_at desc, src desc, seq desc limit $3::int`, [who, like, limit]);
}
/** A spreadsheet runs a cell that starts with one of these as a formula, so it gets a quote mark in front. */
const cell = (v: string | null) => `"${(/^[=+\-@\t\r]/.test(v ?? "") ? "'" : "") + (v ?? "").replaceAll('"', '""')}"`;
export const toCsv = (rows: Activity[]) => [["When (UTC)", "Who", "Kind", "What", "Business", "Details"], ...rows.map((r) => [r.at, r.who, WHO[r.kind], r.title, r.business, r.detail])].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
