/** Everything here describes what this demo really does. When a screen changes, change its guide too. */
export const READERS = { customers: "Customers", brokers: "Brokers", staff: "Staff" } as const;
export type Reader = keyof typeof READERS;
export type Guide = { title: string; for: Reader; intro: string; steps: [string, string][]; go?: [string, string]; more?: string[] };
export const GUIDES: Record<string, Guide> = {
  "get-a-price": { title: "Get a quote", for: "customers", intro: "Five steps, then the annual premium.", steps: [
    ["Business", "Select a business type."],
    ["Coverage", "Typical coverage is preselected. Add or remove any of it."],
    ["Limits", "Enter property values, vehicle value, payroll and limits. Estimates are accepted."],
    ["Term", "Select the state and effective date, and disclose claims from the last 3 years."],
    ["Quote", "Review the premium and save it with your contact details. A saved quote is valid for 30 days."],
    ["Buy", "Accept the terms and pay by card. The policy is issued once payment clears."]], go: ["Quote", "/get-started"], more: ["read-my-bill", "prove-i-am-covered"] },
  "read-my-bill": { title: "Read your statement", for: "customers", intro: "Each charge, credit, payment and refund has its own line.", steps: [
    ["Open Billing", "The balance or refund due is at the top."],
    ["Select a line", "View calculation shows the annual premium, the days in force and the result."],
    ["Check adjustments", "A change posts as a new line linked to the original charge. Posted lines are never edited."]], go: ["Billing", "/cover/billing"], more: ["change-cover", "cancel-and-refunds"] },
  "change-cover": { title: "Change a policy", for: "customers", intro: "The premium change is shown before you confirm.", steps: [
    ["Open Policy", "Go to Change policy."],
    ["Select a change", "Add coverage, change limits, correct an effective date or cancel."],
    ["Review the premium", "Additional or return premium is prorated for the days affected."],
    ["Confirm", "Give a reason. A backdated change also needs confirmation of no known losses."]], go: ["Policy", "/cover"], more: ["read-my-bill"] },
  "cancel-and-refunds": { title: "Cancel a policy", for: "customers", intro: "Unearned premium is refunded pro rata, with no fee.", steps: [
    ["Open Policy, then Cancel policy", "Select a cancellation date. Coverage ends the day before."],
    ["Review the refund", "The amount is shown for each coverage."],
    ["Confirm", "Staff review the refund and send it to the original card. Banks often take 5 to 10 working days."]], go: ["Refunds", "/legal/refunds"], more: ["read-my-bill"] },
  "make-a-claim": { title: "File a claim", for: "customers", intro: "If someone is hurt or in danger, call 911 first.", steps: [
    ["Document the loss", "Take photos and keep damaged items and receipts."],
    ["Open Claims", "Select the coverage and enter the date of loss, a description and an estimate."],
    ["Track it", "Status moves from Reported to In review to Decided. Claim payments aren't part of this demo."]], go: ["Claims", "/cover/claims"], more: ["prove-i-am-covered"] },
  "prove-i-am-covered": { title: "Get proof of insurance", for: "customers", intro: "For a landlord, lender or client.", steps: [
    ["Open Certificate of insurance", "It's under Documents on the Policy page, once the first payment clears."],
    ["Add the certificate holder", "Enter the name of whoever asked for it."],
    ["Print or share", "The link always shows current coverage."],
    ["Vehicles", "Auto ID cards are proof of insurance to keep in each covered vehicle. They appear when the policy includes commercial auto."]], go: ["Documents", "/cover/documents"] },
  "quote-for-a-client": { title: "Quote and issue", for: "brokers", intro: "Start from a client.", steps: [
    ["Select the client", "Open Clients, then New. Select an existing client or add one."],
    ["Complete the quote", "Coverage, limits, then term. The premium and commission show at the end."],
    ["Send or issue", "Email the quote for the client to buy, or issue it once they accept the terms."],
    ["Assistants", "Can prepare quotes. An agent or owner has to issue them."]], go: ["Clients", "/broker"], more: ["change-for-a-client", "stopped-sale"] },
  "change-for-a-client": { title: "Endorse or cancel", for: "brokers", intro: "Changes are recorded under your name.", steps: [
    ["Open the client, then the policy", "Go to Manage policy."],
    ["Make the change", "The additional or return premium shows before you confirm."],
    ["Commission", "10% of collected premium. It's reduced when premium is refunded."]], go: ["Clients", "/broker"] },
  "stopped-sale": { title: "Eligibility", for: "brokers", intro: "A sale needs approved coverage in the state and a valid license there.", steps: [
    ["Check first", "Eligibility shows whether a coverage can be sold in a state."],
    ["License expired", "Renew it, then ask staff to update the expiry date."],
    ["Coverage not approved", "It can't be sold in that state. Remove it from the quote."]], go: ["Eligibility", "/broker/sell"] },
  "roles": { title: "Log in, and what each role can do", for: "staff", intro: "Everyone can look. Only some can change.", steps: [
    ["Log in", "Use the Staff link at the bottom of the site."],
    ["Know your role", "Underwriters handle quotes, policies and claims. Finance handles bills and refunds. The owner can do everything."],
    ["Add someone", "The owner opens People, adds them and gets a password that's shown once."],
    ["Someone left?", "Disable them under People. They're signed out straight away."]], go: ["People", "/admin/people"] },
  "change-a-price": { title: "Change a product's price", for: "staff", intro: "Write it, test it, approve it, and it goes live. No developer needed.", steps: [
    ["Open Products", "The first table shows today's prices."],
    ["Type the new price", "Each one is a yearly percentage of the amount covered. The test beside it moves as you type."],
    ["Read the test", "See what five typical businesses would pay, and what today's customers would pay if they all renewed."],
    ["Save the draft", "Say why. Customers see nothing yet."],
    ["The owner approves it", "Pick today or a day in the next 90. It goes live by itself on that day."],
    ["Who isn't affected", "Policies already sold keep their price. So do quotes, for the 30 days we promised, unless someone changes their answers."],
    ["Changed your mind?", "Select \"Reuse\" on an older list. It starts a new draft."]], go: ["Products", "/admin/products"], more: ["states-and-licenses", "who-changed-what"] },
  "risky-quotes": { title: "Approve a risky quote", for: "staff", intro: "A past claim stops a quote until a person looks at it.", steps: [
    ["Open Reviews", "Quotes with a past claim are at the top."],
    ["Look at the business", "Check the trade, the amounts and the price."],
    ["Approve or decline", "The customer can buy it as soon as you approve. Your name is kept with the decision."],
    ["Past start dates", "The same page lists cover moved into the past. Check the reason they gave, then mark it as checked."]], go: ["Reviews", "/admin/checks"] },
  "send-a-refund": { title: "Send a refund and check it", for: "staff", intro: "You need to be the owner or in finance.", steps: [
    ["Open the policy", "\"Refund due\" shows the amount and the reason."],
    ["Select Refund", "It goes back to the card they paid with."],
    ["Check it arrived", "Reconciliation compares our records with Stripe, line by line."],
    ["Something doesn't match?", "It's at the top in red. If we're only missing the record, select \"Record\"."]], go: ["Reconciliation", "/admin/money"] },
  "states-and-licenses": { title: "States, licenses and stopped sales", for: "staff", intro: "These rules decide what can be sold and where.", steps: [
    ["Open Compliance", "See which covers are approved in each state."],
    ["Change a rule", "It applies to the next sale. Policies already sold don't change."],
    ["Update a license", "Set the date a broker's license runs out. After it, their sales there stop."],
    ["See what was stopped", "Every stopped sale is listed with the reason."]], go: ["Compliance", "/admin/compliance"] },
  "who-changed-what": { title: "Find who changed what", for: "staff", intro: "Nothing in the history can be edited, even by the owner.", steps: [
    ["Open Activity", "The newest change is first."],
    ["Narrow it down", "Pick customers, brokers, staff or AI, or search a name or policy."],
    ["Download it", "You get a file that opens in any spreadsheet."]], go: ["Activity", "/admin/activity"] },
};
export type Faq = { q: string; a: string; guide: string };
export const FAQS: Faq[] = [
  { q: "What coverage does my business need?", a: "Most shops carry property and general liability. Employees usually require workers' compensation, and business vehicles need commercial auto. The quote preselects typical coverage by business type.", guide: "get-a-price" },
  { q: "When does coverage start?", a: "On the effective date, once payment clears. It can be up to 60 days ahead.", guide: "get-a-price" },
  { q: "Why did my premium change?", a: "Coverage, a limit or an effective date changed. The adjustment posts as a second charge or a credit, and the original charge stays as it was.", guide: "read-my-bill" },
  { q: "How is a refund calculated?", a: "Annual premium × days in force ÷ days in the term is earned. Anything billed above that is refunded, with no fee.", guide: "cancel-and-refunds" },
  { q: "What is a deductible?", a: "The part of a claim you pay. It's $1,000 on property, commercial auto and cyber.", guide: "make-a-claim" },
  { q: "How do I send a landlord proof of insurance?", a: "Open Certificate of insurance, add the landlord as certificate holder, then print it or share the link.", guide: "prove-i-am-covered" },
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
