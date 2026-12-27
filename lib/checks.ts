import { money } from "./pricing.ts";

export type Ours = { status: string; amount: number; posted: number | null };
export type Theirs = { paid: boolean; amount: number } | null;

/** Compares one payment in our books with the processor's record of it. Null means they agree. */
export function compare(kind: "payment" | "refund", ours: Ours, theirs: Theirs): string | null {
  const done = ours.status === "succeeded";
  if (done && ours.posted !== ours.amount) return "Marked as successful, but the statement line is missing or has a different amount.";
  if (!done && ours.posted !== null) return "On the statement, but not marked as successful.";
  if (!theirs) return done ? "Stripe has no record of this." : null;
  if (done && !theirs.paid) return `Successful here, but Stripe says the ${kind} didn't go through.`;
  if (!done && theirs.paid) return `Stripe completed this ${kind}, but it isn't on the statement.`;
  if (done && theirs.amount !== ours.amount) return `We recorded ${money(ours.amount)}, but Stripe recorded ${money(theirs.amount)}.`;
  return null;
}
