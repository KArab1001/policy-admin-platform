export type Row = Record<string, any>;
export type Q = <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
import { BASE } from "./pricing.ts";
type Driver = { query: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };

/** Sample rules, made up for the demo. Admin can change them. */
export const RULES_SQL = `insert into state_rules select s, p, case when s='FL' then 'no' when s='NY' and p='cyber' then 'review' else 'yes' end
  from unnest(array['CA','NY','TX','FL']) s, unnest(array['property','liability','auto','workers','cyber']) p on conflict do nothing`;
/** Sample licenses for the sample brokers, added once. */
export const LICENSES_SQL = `insert into licenses select 'lic_' || u.id || v.state, u.id, v.state, to_char(current_date + v.days, 'YYYY-MM-DD'), to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  from broker_users u join (values ('dana@bayside.example','CA',276),('dana@bayside.example','TX',276),('dana@bayside.example','NY',-28),('leo@bayside.example','CA',200),('omar@harbor.example','CA',150),('omar@harbor.example','TX',150)) v(email,state,days) on v.email=u.email
  where not exists (select 1 from licenses)`;
const SCHEMA = `
create table if not exists customers (id text primary key, business text not null, owner text not null, email text not null, created_at text not null);
create table if not exists policies (id text primary key, number text not null unique, customer_id text not null references customers(id),
  start_date text not null, end_date text not null, status text not null, cancelled_on text, created_at text not null);
create table if not exists coverages (id text primary key, policy_id text not null references policies(id), product text not null, name text not null,
  insured_value integer not null, rate_bps integer not null, annual integer not null, effective_date text not null, created_at text not null);
create table if not exists payments (id text primary key, policy_id text not null references policies(id), direction text not null, amount integer not null check (amount > 0),
  status text not null, provider text not null, session_id text, provider_ref text, refund_of text references payments(id), created_at text not null, updated_at text not null);
create table if not exists ledger (seq bigserial primary key, id text not null unique, policy_id text not null references policies(id), coverage_id text references coverages(id),
  type text not null, amount integer not null, title text not null, reason text, calc jsonb, corrects_id text references ledger(id),
  payment_id text unique references payments(id), actor text not null, created_at text not null);
create table if not exists payment_entries (payment_id text not null references payments(id), entry_id text not null references ledger(id), primary key (payment_id, entry_id));
create table if not exists events (seq bigserial primary key, policy_id text not null references policies(id), title text not null, detail text not null, actor text not null, created_at text not null);
create table if not exists integration_log (seq bigserial primary key, external_id text unique, provider text not null, mode text not null, action text not null,
  status text not null, detail text not null, policy_id text, created_at text not null);
alter table customers add column if not exists trade text;
alter table customers add column if not exists address text;
alter table customers add column if not exists broker_id text;
alter table customers add column if not exists agent_id text;
alter table policies add column if not exists rated_from text;
alter table coverages add column if not exists ended_on text;
alter table coverages add column if not exists replaces text;
update coverages set product='property' where product='studio';
create table if not exists brokers (id text primary key, name text not null, commission_bps integer not null, created_at text not null);
create table if not exists broker_users (id text primary key, broker_id text not null references brokers(id), name text not null, email text not null unique, role text not null check (role in ('owner','agent','assistant')), created_at text not null);
create table if not exists quotes (id text primary key, number text not null unique, customer_id text not null references customers(id), label text not null, step integer not null, status text not null,
  review text not null default 'none', answers jsonb not null, started_by text not null, policy_id text references policies(id), expires_on text, created_at text not null, updated_at text not null);
update quotes set answers=replace(answers::text, '"studio"', '"property"')::jsonb where answers->'covers' ? 'studio';
create table if not exists quote_events (seq bigserial primary key, quote_id text not null references quotes(id), title text not null, actor text not null, created_at text not null);
create table if not exists claims (id text primary key, number text not null, policy_id text not null references policies(id), coverage_id text not null references coverages(id), happened_on text not null, what text not null, estimate integer not null, status text not null, created_at text not null);
create table if not exists checked (entry_id text primary key references ledger(id), checked_at text not null);
create or replace function ledger_is_append_only() returns trigger as $$ begin raise exception 'ledger entries cannot be edited'; end $$ language plpgsql;
drop trigger if exists ledger_no_update on ledger;
create trigger ledger_no_update before update on ledger for each row execute function ledger_is_append_only();
create table if not exists state_rules (state text not null, product text not null, status text not null check (status in ('yes','review','no')), primary key (state, product));
create table if not exists licenses (id text primary key, user_id text not null references broker_users(id), state text not null, expires_on text not null, created_at text not null, unique (user_id, state));
create table if not exists audit (seq bigserial primary key, business text, title text not null, detail text not null, actor text not null, created_at text not null);
create table if not exists ai_keys (id text primary key, customer_id text not null references customers(id), name text not null, hash text not null unique, tail text not null, can_claim boolean not null, created_at text not null, last_used_at text, revoked_at text);
create table if not exists claim_drafts (id text primary key, customer_id text not null references customers(id), policy_id text not null references policies(id), coverage_id text not null references coverages(id), happened_on text not null, what text not null, estimate integer not null, key_name text not null, status text not null, created_at text not null);
create table if not exists staff (id text primary key, name text not null, email text not null, role text not null, password_hash text, created_at text not null, removed_at text);
create table if not exists tries (key text not null, at text not null);
create index if not exists tries_key on tries (key, at);
create table if not exists messages (id text primary key, number text not null, email text not null, topic text not null, body text not null, created_at text not null, answered_at text, answered_by text);
create table if not exists tallies (day text not null, what text not null, n integer not null, primary key (day, what));
create or replace function history_is_append_only() returns trigger as $$ begin raise exception 'history cannot be edited'; end $$ language plpgsql;
drop trigger if exists events_no_update on events;
create trigger events_no_update before update on events for each row execute function history_is_append_only();
drop trigger if exists quote_events_no_update on quote_events;
create trigger quote_events_no_update before update on quote_events for each row execute function history_is_append_only();
drop trigger if exists audit_no_change on audit;
create trigger audit_no_change before update or delete on audit for each row execute function history_is_append_only();
alter table quotes add column if not exists rates jsonb;
alter table policies add column if not exists renews text references policies(id);
create table if not exists claim_photos (id text primary key, claim_id text not null references claims(id), type text not null, data text not null, created_at text not null);
create index if not exists claim_photos_claim on claim_photos (claim_id);
create table if not exists price_lists (id text primary key, version integer not null unique, rates jsonb not null, status text not null check (status in ('draft','approved','dropped')), reason text not null,
  made_by text not null, updated_at text not null, approved_by text, live_from text);
insert into price_lists select 'prl_first', 1, '${JSON.stringify(BASE)}'::jsonb, 'approved', 'Initial rates.', 'Automatic', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'Automatic', to_char(now() at time zone 'utc', 'YYYY-MM-DD') on conflict do nothing;
create or replace function approved_prices_stay() returns trigger as $$ begin if old.status='approved' and new.rates<>old.rates then raise exception 'approved prices cannot be edited'; end if; return new; end $$ language plpgsql;
drop trigger if exists price_lists_stay on price_lists;
create trigger price_lists_stay before update on price_lists for each row execute function approved_prices_stay();
${RULES_SQL};
${LICENSES_SQL};
`;

async function connect(): Promise<Driver> {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(727401)");
      await client.query(SCHEMA);
      await client.query("commit");
    } catch (e) { await client.query("rollback"); throw e; } finally { client.release(); }
    return {
      query: async (s, p) => (await pool.query(s, p as any[])).rows as any,
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const out = await fn(async (s, p) => (await c.query(s, p as any[])).rows as any);
          await c.query("commit");
          return out;
        } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
      },
    };
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Connect a Postgres database to this project.");
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.PGLITE_DIR ?? ".data/pg";
  if (!dir.startsWith("memory:")) mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir);
  await db.exec(SCHEMA);
  return {
    query: async (s, p) => (await db.query(s, p as any[])).rows as any,
    tx: (fn) => db.transaction((t) => fn(async (s, p) => (await t.query(s, p as any[])).rows as any)) as any,
  };
}

const g = globalThis as unknown as { __corgi?: Promise<Driver> };
const driver = () => (g.__corgi ??= connect().catch((e) => { g.__corgi = undefined; throw e; }));
export const query: Q = async (s, p) => (await driver()).query(s, p) as any;
export const tx = async <T>(fn: (q: Q) => Promise<T>): Promise<T> => (await driver()).tx(fn);
