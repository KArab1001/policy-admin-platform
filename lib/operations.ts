import { query } from "./db.ts";
import { stripe } from "./integrations.ts";
import { compare, type Theirs } from "./checks.ts";
import type { Payment } from "./services.ts";

export type Check = { payment: Payment; business: string; problem: string | null; checkedWith: "Stripe" | "Own records only"; fixable: boolean };

/** Read-only. Asks Stripe about each payment we know of and compares it with the statement. */
export async function moneyCheck(limit = 40): Promise<Check[]> {
  const rows = await query<Payment & { business: string; posted: number | null }>(
    `select p.*, c.business, abs(l.amount) as posted from payments p join policies x on x.id=p.policy_id join customers c on c.id=x.customer_id and x.status<>'void'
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
