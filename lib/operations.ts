import { query } from "./db.ts";
import { stripe } from "./integrations.ts";
import { compare, type Theirs } from "./checks.ts";
import { listPolicies, today, type Payment } from "./services.ts";
import { daysBetween, money, plural } from "./pricing.ts";

export type Task = { policyId: string; business: string; title: string; detail: string; urgent: boolean };

/** The broker's to-do list, worked out from the books so nobody has to go looking. */
export async function workQueue(): Promise<Task[]> {
  const [policies, failed, billed] = await Promise.all([
    listPolicies(),
    query<Payment>("select distinct on (policy_id, direction) * from payments where status not in ('expired') order by policy_id, direction, created_at desc"),
    query("select policy_id, min(created_at) as since from ledger l where amount>0 and payment_id is null and not exists (select 1 from payment_entries pe join payments p on p.id=pe.payment_id where pe.entry_id=l.id and p.status='succeeded') group by policy_id"),
  ]);
  const tasks: Task[] = [];
  for (const p of policies) {
    const add = (title: string, detail: string, urgent: boolean) => tasks.push({ policyId: p.id, business: p.business, title, detail, urgent });
    const last = (d: string) => failed.find((x) => x.policy_id === p.id && x.direction === d);
    if (p.balance < 0) {
      if (last("refund")?.status === "pending") add("Refund on its way", `${money(-p.balance)} is waiting for Stripe.`, false);
      else add("Send a refund", `${money(-p.balance)} is owed to the customer.${last("refund")?.status === "failed" ? " The last attempt failed." : ""}`, true);
    }
    if (p.balance > 0) {
      const since = billed.find((b) => b.policy_id === p.id)?.since;
      const days = since ? daysBetween(since.slice(0, 10), today()) : 0;
      if (last("payment")?.status === "failed") add("Card was declined", `${money(p.balance)} is still unpaid.`, true);
      else add("Waiting for payment", `${money(p.balance)}, ${days ? `billed ${plural(days, "day")} ago` : "billed today"}.`, days >= 14);
    }
  }
  return tasks.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

export type Check = { payment: Payment; business: string; problem: string | null; checkedWith: "Stripe" | "Own records only"; fixable: boolean };

/** Read-only. Asks Stripe about each payment we know of and compares it with the statement. */
export async function moneyCheck(limit = 40): Promise<Check[]> {
  const rows = await query<Payment & { business: string; posted: number | null }>(
    `select p.*, c.business, abs(l.amount) as posted from payments p join policies x on x.id=p.policy_id join customers c on c.id=x.customer_id
     left join ledger l on l.payment_id=p.id order by p.created_at desc limit ${Math.floor(limit)}`);
  const s = stripe();
  return Promise.all(rows.map(async (p): Promise<Check> => {
    const base = { payment: p, business: p.business };
    if (p.provider !== "stripe" || !s) {
      const problem = compare(p.direction, p, { paid: p.status === "succeeded", amount: p.amount });
      return { ...base, problem, checkedWith: "Own records only", fixable: false };
    }
    let theirs: Theirs = null;
    try {
      if (p.direction === "refund") {
        if (p.provider_ref) { const r = await s.refunds.retrieve(p.provider_ref); theirs = { paid: r.status === "succeeded", amount: r.amount }; }
      } else if (p.session_id) {
        const c = await s.checkout.sessions.retrieve(p.session_id);
        theirs = { paid: c.payment_status === "paid", amount: c.amount_total ?? 0 };
      }
    } catch (e) {
      console.error("money check failed", e);
      return { ...base, problem: "Couldn't reach Stripe to check this. Try again.", checkedWith: "Stripe", fixable: false };
    }
    return { ...base, problem: compare(p.direction, p, theirs), checkedWith: "Stripe", fixable: p.direction === "payment" && p.status !== "succeeded" && Boolean(theirs?.paid) };
  }));
}
