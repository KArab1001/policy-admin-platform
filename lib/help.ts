/** Everything here describes what this demo really does. When a screen changes, change its guide too. */
export const READERS = { customers: "Customers", brokers: "Brokers", staff: "Staff" } as const;
export type Reader = keyof typeof READERS;
export type Guide = { title: string; for: Reader; intro: string; steps: [string, string][]; go?: [string, string]; more?: string[] };
export const GUIDES: Record<string, Guide> = {
  "get-a-price": { title: "Get a quote", for: "customers", intro: "Five steps, then the annual premium.", steps: [
    ["Business", "Select a business type."],
    ["Coverage", "Select one or more coverages."],
    ["Limits", "Enter property values, vehicle value, payroll and limits. Estimates are accepted."],
    ["Term", "Select the state and effective date, and disclose claims from the last 3 years."],
    ["Quote", "Review the premium and save it with your contact details. A saved quote is valid for 30 days."],
    ["Buy", "Accept the terms and pay by card. The policy is issued once payment clears."]], go: ["Quote", "/get-started"], more: ["read-my-bill", "prove-i-am-covered"] },
  "read-my-bill": { title: "Read your statement", for: "customers", intro: "Each charge, credit, payment and refund has its own line.", steps: [
    ["Open Billing", "The balance or refund due is at the top."],
    ["Select a line", "Calculation shows the annual premium, the days in force and the result."],
    ["Check adjustments", "A change posts as a new line linked to the original charge. Posted lines are never edited."]], go: ["Billing", "/cover/billing"], more: ["change-cover", "cancel-and-refunds"] },
  "change-cover": { title: "Change a policy", for: "customers", intro: "The premium change is shown before you confirm.", steps: [
    ["Open Policy", "Go to Change policy."],
    ["Select a change", "Add coverage, change limits, correct an effective date or cancel."],
    ["Review the premium", "Additional or return premium is prorated for the days affected."],
    ["Confirm", "Give a reason. A backdated change also needs confirmation of no known losses."]], go: ["Policy", "/cover"], more: ["read-my-bill"] },
  "cancel-and-refunds": { title: "Cancel a policy", for: "customers", intro: "Unearned premium is refunded pro rata, with no fee.", steps: [
    ["Open Policy, then Cancel policy", "Select a cancellation date. Coverage ends the day before."],
    ["Review the refund", "The amount is shown for each coverage."],
    ["Confirm", "Staff review the refund and send it to the original card. Banks typically post it within 5 to 10 business days."]], go: ["Refunds", "/legal/refunds"], more: ["read-my-bill"] },
  "renew-a-policy": { title: "Renew a policy", for: "customers", intro: "Opens 60 days before the policy expires.", steps: [
    ["Open Renewal", "The premium for the next term is shown beside this term, at current rates."],
    ["Update the amounts", "Change insured values, vehicle values, payroll or limits. The premium updates."],
    ["Pay", "The next term is confirmed once payment clears. It starts the day the current term ends."],
    ["After renewing", "Changes to the current term don't carry over. Make them on the Renewal page as well."]], go: ["Renewal", "/cover/renewal"], more: ["change-cover", "cancel-and-refunds"] },
  "make-a-claim": { title: "File a claim", for: "customers", intro: "In an emergency, call 911 first.", steps: [
    ["Document the loss", "Take photos and keep damaged items and receipts."],
    ["Open Claims", "Select the coverage and enter the date of loss, a description and an estimate. Up to 4 photos can be attached, now or while the claim is open."],
    ["Track it", "Status moves from Reported to In review to Decided. Claim payments aren't part of this demo."]], go: ["Claims", "/cover/claims"], more: ["prove-i-am-covered"] },
  "prove-i-am-covered": { title: "Get proof of insurance", for: "customers", intro: "For a landlord, lender or client.", steps: [
    ["Open Certificate of insurance", "Under Documents on the Policy page, once the first payment clears."],
    ["Issue the certificate", "Enter the certificate holder's name and address. Issued certificates are listed with the date and issuer."],
    ["Send it", "Open the certificate to print it or copy its link. The link always shows current coverage."],
    ["Vehicles", "Auto ID cards are proof of insurance to keep in each covered vehicle. They appear when the policy includes commercial auto."]], go: ["Documents", "/cover/documents"] },
  "renew-a-client": { title: "Renew a client", for: "brokers", intro: "Policies expiring within 60 days are listed under To do.", steps: [
    ["Open the renewal", "Select it under To do, or open the policy and select Renewal."],
    ["Email it", "The client reviews the amounts and pays themselves."],
    ["Or renew it", "Confirm the amounts with the client, then select Renew. The client is billed for the next term."]], go: ["Clients", "/broker"], more: ["change-for-a-client"] },
  "quote-for-a-client": { title: "Quote and issue", for: "brokers", intro: "Start from a client.", steps: [
    ["Start with the client", "Open an existing client and select Quote, or select Add to enter a new client."],
    ["Or invite the client", "Select Invite and the client completes the quote from a link. They stay on your client list."],
    ["Complete the quote", "Coverage, limits and term. The premium and commission show at the end."],
    ["Send or issue", "Email the quote for the client to buy, or issue it once they accept the terms."],
    ["Assistants", "Can prepare quotes. An agent or owner has to issue them."]], go: ["Clients", "/broker"], more: ["change-for-a-client", "stopped-sale"] },
  "change-for-a-client": { title: "Endorse or cancel", for: "brokers", intro: "Changes are recorded under your name.", steps: [
    ["Open the client, then the policy", "Go to Manage policy."],
    ["Make the change", "The additional or return premium shows before you confirm."],
    ["Commission", "10% of collected premium, less refunds. Shown under Commission."]], go: ["Clients", "/broker"] },
  "stopped-sale": { title: "Eligibility", for: "brokers", intro: "A sale needs approved coverage in the state and a valid license there.", steps: [
    ["Check first", "Eligibility shows whether a coverage can be sold in a state."],
    ["License expired", "Renew it, then ask staff to update the expiry date."],
    ["Coverage not approved", "It can't be sold in that state. Remove it from the quote."]], go: ["Eligibility", "/broker/sell"] },
  "roles": { title: "Staff roles", for: "staff", intro: "All roles have read access. Changes depend on the role.", steps: [
    ["Log in", "Use the Staff link in the site footer."],
    ["Permissions", "Underwriters manage quotes, policies and claims. Finance manages billing and refunds. The owner has full access."],
    ["Add a user", "The owner adds staff under People. The temporary password is shown once."],
    ["Remove a user", "Disable the account under People. The user is logged out immediately."]], go: ["People", "/admin/people"] },
  "change-a-price": { title: "Change a rate", for: "staff", intro: "Draft, review, approve, live.", steps: [
    ["Open Products", "Current rates are at the top."],
    ["Enter the new rate", "Each rate is an annual percentage of its basis."],
    ["Review the impact", "Compares sample businesses and in-force premium at the current and new rates."],
    ["Save the draft", "A reason is required. Customers aren't affected."],
    ["Approve", "The owner approves the draft and sets an effective date within 90 days."],
    ["Existing business", "In-force policies keep their rates. Open quotes keep theirs for 30 days, unless edited."],
    ["Restore a previous list", "Select Reuse to start a draft from it."]], go: ["Products", "/admin/products"], more: ["states-and-licenses", "who-changed-what"] },
  "risky-quotes": { title: "Underwriting referrals", for: "staff", intro: "Quotes with a prior claim are held for review.", steps: [
    ["Open Reviews", "Prior claims referrals are listed first."],
    ["Review the risk", "Check the business type, limits and premium."],
    ["Approve or decline", "An approved quote can be issued immediately. The decision is logged with your name."],
    ["Backdated effective dates", "Review the supporting document, then accept the change."]], go: ["Reviews", "/admin/checks"] },
  "send-a-refund": { title: "Issue a refund", for: "staff", intro: "Requires the finance or owner role.", steps: [
    ["Open the policy", "Refund due shows the amount and the reason."],
    ["Select Refund", "The refund is sent to the original card."],
    ["Reconcile", "Reconciliation compares each payment and refund with Stripe."],
    ["Resolve a mismatch", "Mismatches are listed first. Select Record to add a missing entry."]], go: ["Reconciliation", "/admin/money"] },
  "states-and-licenses": { title: "States and licenses", for: "staff", intro: "Controls where each coverage can be sold, and by whom.", steps: [
    ["Open Compliance", "Shows coverage approval by state."],
    ["Update a state", "Applies to new sales. In-force policies aren't affected."],
    ["Update a license", "Sales in that state are blocked after the expiration date."],
    ["Blocked sales", "Each blocked sale is listed with the reason."]], go: ["Compliance", "/admin/compliance"] },
  "who-changed-what": { title: "Audit trail", for: "staff", intro: "Entries can't be edited or deleted.", steps: [
    ["Open Activity", "Newest entries are first."],
    ["Filter", "By customer, broker, staff or AI, or search by name or policy."],
    ["Download", "Exports a CSV file."]], go: ["Activity", "/admin/activity"] },
};
export type Faq = { q: string; a: string; guide: string };
export const FAQS: Faq[] = [
  { q: "What coverage does my business need?", a: "Most shops carry property and general liability. Employees usually require workers' compensation, and business vehicles need commercial auto.", guide: "get-a-price" },
  { q: "When does coverage start?", a: "On the effective date, once payment clears. It can be up to 60 days ahead.", guide: "get-a-price" },
  { q: "Why did my premium change?", a: "Coverage, a limit or an effective date changed. The adjustment posts as a second charge or a credit, and the original charge stays as it was.", guide: "read-my-bill" },
  { q: "How is a refund calculated?", a: "Annual premium × days in force ÷ days in the term is earned. Anything billed above that is refunded, with no fee.", guide: "cancel-and-refunds" },
  { q: "What is the deductible?", a: "$1,000 per claim on property, commercial auto and cyber. General liability and workers' compensation have none.", guide: "make-a-claim" },
  { q: "How do I send a landlord proof of insurance?", a: "Open Certificate of insurance, issue one with the landlord as certificate holder, then print it or send the link.", guide: "prove-i-am-covered" },
];
/** Finds guides and answers that share words with what someone typed. */
const SKIP = new Set("a an and are can do does how i in is it my of on or the to what when why will your you for with".split(" "));
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter((w) => w.length > 1 && !SKIP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));
export function search(text: string) {
  const want = [...new Set(words(text))];
  if (!want.length) return [];
  const score = (title: string, body: string) => { const t = words(title), b = words(body); return want.reduce((n, w) => n + (t.some((x) => x.startsWith(w)) ? 3 : b.some((x) => x.startsWith(w)) ? 1 : 0), 0); };
  return [...FAQS.map((f) => ({ title: f.q, text: f.a, href: `/help/${f.guide}`, n: score(f.q, f.a) })),
    ...Object.entries(GUIDES).map(([k, g]) => ({ title: g.title, text: `Guide for ${READERS[g.for].toLowerCase()}. ${g.intro}`, href: `/help/${k}`, n: score(g.title, g.intro + g.steps.flat().join(" ")) }))]
    .filter((x) => x.n >= Math.ceil(want.length / 2)).sort((a, b) => b.n - a.n).slice(0, 6);
}
