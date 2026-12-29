import { createHash, randomBytes } from "node:crypto";
import { note } from "./audit.ts";
import { query, tx, type Row } from "./db.ts";
import { PRODUCTS, basisOf, money, niceDate, type ProductKey } from "./pricing.ts";
import { checkLoss, listClaims, reportLoss, type Loss } from "./sales.ts";
import { UserError, event, getPolicy, id, listPolicies, must, now } from "./services.ts";

// A customer can give their own AI assistant a key. It reads their policy and can draft a claim. It can never pay, change, cancel or send.
const MAX_KEYS = 5, MAX_DRAFTS = 5;
const hash = (key: string) => createHash("sha256").update(key).digest("hex");
export type Key = { id: string; customer_id: string; name: string; tail: string; can_claim: boolean; created_at: string; last_used_at: string | null; business: string };

/** Returns the key once. Only a fingerprint of it is kept, so nobody can look it up later. */
export async function makeKey(customer: Row, name: string, canClaim: boolean) {
  const label = name.trim().slice(0, 40);
  must(label, "Enter a connection name.");
  must((await keysFor(customer.id)).length < MAX_KEYS, `You can have ${MAX_KEYS} connections at a time. Revoke one first.`);
  const key = "corgi_" + randomBytes(24).toString("base64url");
  await query("insert into ai_keys (id,customer_id,name,hash,tail,can_claim,created_at) values ($1,$2,$3,$4,$5,$6,$7)", [id("key"), customer.id, label, hash(key), key.slice(-4), canClaim, now()]);
  await note(customer.business, "AI access switched on", `${label}. It can read the policy${canClaim ? " and draft claims" : ""}.`, customer.owner);
  return key;
}
export const keysFor = (customerId: string) => query<Key>("select * from ai_keys where customer_id=$1 and revoked_at is null order by created_at", [customerId]);
export async function dropKey(customer: Row, keyId: string) {
  const [k] = await query("update ai_keys set revoked_at=$1 where id=$2 and customer_id=$3 and revoked_at is null returning name", [now(), keyId, customer.id]);
  must(k, "That connection is already revoked.");
  await note(customer.business, "AI access switched off", `${k.name}.`, customer.owner);
}
export async function whoseKey(key: string): Promise<Key | null> {
  const [k] = await query<Key>("update ai_keys k set last_used_at=$1 from customers c where c.id=k.customer_id and k.hash=$2 and k.revoked_at is null returning k.*, c.business", [now(), hash(key)]);
  return k ?? null;
}

const none = { type: "object", properties: {}, additionalProperties: false };
export const toolsFor = (k: Key) => [
  { name: "get_policy", description: "The business's current policy: dates, and what each cover is for. Amounts are US dollars.", inputSchema: none, annotations: { readOnlyHint: true } },
  { name: "get_bill", description: "Every charge, payment and refund, with the reason, and what is owed now.", inputSchema: none, annotations: { readOnlyHint: true } },
  { name: "list_claims", description: "Claims already sent, and where each one is.", inputSchema: none, annotations: { readOnlyHint: true } },
  ...(k.can_claim ? [{ name: "draft_claim", description: "Prepares a claim for the customer to check. It is not sent until they log in and submit it, so tell them that. Get coverageId from get_policy.",
    inputSchema: { type: "object", additionalProperties: false, required: ["coverageId", "on", "what", "estimate"], properties: { coverageId: { type: "string" }, on: { type: "string", description: "The day it happened, YYYY-MM-DD" }, what: { type: "string", maxLength: 600 }, estimate: { type: "number", description: "Rough cost in US dollars" } } }, annotations: { readOnlyHint: false, destructiveHint: false } }] : []),
];

export async function runTool(k: Key, name: string, a: Row): Promise<unknown> {
  must(toolsFor(k).some((t) => t.name === name), "This connection doesn't have that permission.");
  const [p] = await listPolicies(k.customer_id), v = p && (await getPolicy(p.id));
  must(v, "No policy on this account.");
  if (name === "get_policy") return { business: k.business, policy: v.policy.number, status: v.policy.status, starts: v.policy.start_date, ends: v.policy.cancelled_on ?? v.policy.end_date,
    covers: v.coverages.map((c) => ({ coverageId: c.id, name: c.name, kind: PRODUCTS[c.product as ProductKey].label, [basisOf(c.product)]: money(c.insured_value), pricePerYear: money(c.annual), from: c.effective_date, until: c.ended_on ?? v.policy.cancelled_on ?? v.policy.end_date })) };
  if (name === "get_bill") return { owedNow: money(Math.max(0, v.balance)), dueBack: money(Math.max(0, -v.balance)), lines: v.ledger.map((l) => ({ on: l.created_at.slice(0, 10), what: l.title, amount: money(l.amount), reason: l.reason })) };
  if (name === "list_claims") return (await listClaims(v.policy.id)).map((c) => ({ number: c.number, cover: c.cover, happened: c.happened_on, status: c.status, estimate: money(c.estimate) }));
  const loss: Loss = { policyId: v.policy.id, coverageId: String(a.coverageId ?? ""), on: String(a.on ?? ""), what: String(a.what ?? ""), estimate: Math.round(Number(a.estimate) * 100) };
  const c = await checkLoss(loss);
  return tx(async (q) => {
    await q("select id from customers where id=$1 for update", [k.customer_id]);
    must((await q("select 1 from claim_drafts where customer_id=$1 and status='waiting'", [k.customer_id])).length < MAX_DRAFTS, `There are already ${MAX_DRAFTS} drafts awaiting customer review.`);
    await q("insert into claim_drafts values ($1,$2,$3,$4,$5,$6,$7,$8,'waiting',$9)", [id("dft"), k.customer_id, loss.policyId, loss.coverageId, loss.on, loss.what.trim().slice(0, 600), loss.estimate, k.name, now()]);
    await event(q, loss.policyId, "Claim drafted, not sent", `${c.name}, ${niceDate(loss.on)}, about ${money(loss.estimate)}.`, `AI: ${k.name}`);
    return { saved: true, sent: false, next: "The customer must log in, open Claims, review it and submit it." };
  });
}

export const draftsFor = (customerId: string) => query("select d.*, v.name as cover from claim_drafts d join coverages v on v.id=d.coverage_id where d.customer_id=$1 and d.status='waiting' order by d.created_at", [customerId]);
/** The customer's version is what gets sent, never the AI's. Claiming the draft first means two clicks send one claim. */
export async function sendDraft(customerId: string, draftId: string, i: Omit<Loss, "policyId">) {
  const [d] = await query("update claim_drafts set status='sent' where id=$1 and customer_id=$2 and status='waiting' returning policy_id", [draftId, customerId]);
  must(d, "That draft has already been submitted or deleted.");
  try { return await reportLoss({ ...i, policyId: d.policy_id }); }
  catch (e) { await query("update claim_drafts set status='waiting' where id=$1", [draftId]); throw e; }
}
export async function dropDraft(customerId: string, draftId: string) {
  const [d] = await query("update claim_drafts set status='removed' where id=$1 and customer_id=$2 and status='waiting' returning policy_id, key_name", [draftId, customerId]);
  must(d, "That draft has already been submitted or deleted.");
  await event(query, d.policy_id, "Claim draft removed", `Drafted by ${d.key_name}.`, "Customer");
}

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
/** Model Context Protocol, the part that needs no session: say hello, list the tools, use one. Null means there's nothing to answer. */
export async function answer(k: Key, m: any): Promise<object | null> {
  if (!m || Array.isArray(m) || m.jsonrpc !== "2.0" || typeof m.method !== "string") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Send one JSON-RPC 2.0 message." } };
  if (m.id === undefined || m.id === null) return null;
  const ok = (result: object) => ({ jsonrpc: "2.0", id: m.id, result });
  if (m.method === "initialize") return ok({ protocolVersion: VERSIONS.includes(m.params?.protocolVersion) ? m.params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: "corgi-trial-demo", version: "1.0.0" }, instructions: "A demo insurance policy, not real cover. You can read it. You can't pay, change or cancel anything." });
  if (m.method === "ping") return ok({});
  if (m.method === "tools/list") return ok({ tools: toolsFor(k) });
  if (m.method !== "tools/call") return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } };
  try { return ok({ content: [{ type: "text", text: JSON.stringify(await runTool(k, String(m.params?.name), m.params?.arguments ?? {})) }] }); }
  catch (e) {
    if (!(e instanceof UserError)) console.error("ai tool failed", e);
    return ok({ isError: true, content: [{ type: "text", text: e instanceof UserError ? e.message : "Something went wrong and nothing was changed." }] });
  }
}
