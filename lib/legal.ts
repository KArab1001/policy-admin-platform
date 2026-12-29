/** The version people agree to. Change it whenever the wording changes, so each yes points at the right words. */
export const TERMS = "sample 2, 29 Dec 2026";
export type Doc = { title: string; intro: string; parts: [string, (string | string[])][] };
/** Sample wording. The facts about how this demo behaves are true and should be kept true. */
export const DOCS: Record<string, Doc> = {
  terms: { title: "Terms of use", intro: "The rules for using this site and buying coverage on it.", parts: [
    ["Who we are", "This is a work trial demo of a policy platform for Corgi. It doesn't sell real insurance, and nothing you do here covers a real business."],
    ["Your account", ["Use made-up details. Customer and broker accounts have no password, so anyone who knows the email can open them.", "Tell us if something looks wrong on your account."]],
    ["Your answers", "The price depends on what you tell us. If an answer is wrong or changes, tell us, because it can change your price or whether a claim is paid."],
    ["Paying", ["You see the full price before you pay.", "Card payments go through Stripe in test mode. Use Stripe's test card, never a real one.", "If a payment fails, coverage doesn't start."]],
    ["Changes and cancellation", "You can change or cancel on any day. The premium change or refund is shown first. See Cancellation and refunds."],
    ["If we get it wrong", "Tell us and we'll look into it. See Complaints."],
  ] },
  policy: { title: "Policy wording", intro: "Coverage, exclusions and policyholder duties.", parts: [
    ["Commercial property", ["Covered: fire, smoke, theft and burst pipes, for contents, stock and equipment.", "Not covered: flood, earthquake, wear and tear, and the building itself."]],
    ["General liability", ["Covered: third-party bodily injury and property damage.", "Not covered: injuries to your own employees."]],
    ["Commercial auto", ["Covered: collision, theft and physical damage to scheduled vehicles.", "Not covered: vehicles not listed on the policy."]],
    ["Workers' compensation", ["Covered: medical expenses and lost wages for work-related injuries.", "Not covered: injuries outside of work."]],
    ["Cyber", ["Covered: breach response and data recovery after an attack or leak.", "Not covered: hardware replacement for wear or age."]],
    ["Deductible", "$1,000 per claim on commercial property, commercial auto and cyber. On a $9,000 loss, the policy pays $8,000."],
    ["Policy period", "A loss is covered only if it occurs while the coverage is in force. The cancellation date itself is not covered and is not charged."],
    ["Your duties", ["Tell us when property values, vehicles or payroll change.", "Report a loss promptly, and keep photos and receipts.", "Don't admit liability or agree to a payment before contacting us."]],
  ] },
  refunds: { title: "Cancellation and refunds", intro: "A policy can be cancelled on any day. Unearned premium is refunded pro rata.", parts: [
    ["Calculation", "Earned premium is the annual premium × days in force ÷ days in the term. Anything billed above that is refunded. There is no cancellation fee."],
    ["Example", "Annual premium of $1,460, cancelled after 100 days. Earned premium is $400.00, so $1,060.00 is refunded."],
    ["Timing", "Refunds are reviewed, then sent to the original card. Banks often take 5 to 10 working days to post them. Billing shows when it was sent."],
    ["Removed or reduced coverage", "Calculated the same way. Unearned premium at the previous limit is credited, and any new limit is charged for the same days."],
    ["Outstanding balance", "If you cancel before paying, you owe the earned premium only."],
  ] },
  privacy: { title: "Privacy", intro: "What we keep, why, and how to have it removed.", parts: [
    ["What we keep", ["What you type: business name, your name, email, address, and your answers about coverage.", "What you do: quotes, changes, claims, payments and messages.", "We never see or keep card numbers. Stripe handles those."]],
    ["Why", "To price your coverage, run your policy, answer you, and show who changed what."],
    ["Cookies", "One, to keep you signed in. It lasts 7 days, or 12 hours for staff. There's no advertising or tracking cookie. While you get a price, your answers stay in that browser tab until you give us your name."],
    ["Counting visits", "We count how many times a page is opened each day. The count isn't linked to you, your device or your address."],
    ["Stopping abuse", "When someone sends a message or tries a staff login, we keep a scrambled form of their internet address for about a day."],
    ["Who else is involved", ["Stripe takes payments and Resend sends emails, both in test mode.", "Vercel hosts the site.", "Photos and clips load from Pexels, which sees your internet address."]],
    ["If you connect your own AI", "It can read your policy, bill and claims until you revoke its key."],
    ["This is a demo", "Staff and reviewers can see customer records here, so please use made-up details. To have something removed, use the contact page. The sample data is also reset from time to time, which deletes everything customers entered except messages and the staff activity log."],
  ] },
  licensing: { title: "Licensing", intro: "Who sells, who insures, and in which states.", parts: [
    ["In this demo", "No one is licensed to sell through this site, and no insurer stands behind the policies on it. The states, approvals and broker licenses are made up."],
    ["How a real sale is checked", ["The state must have approved the coverage.", "The broker must hold a license in that state that hasn't run out.", "If either is missing, the sale stops and staff can see why."]],
    ["What a real page needs", ["The insurer's legal name and registration number.", "The seller's license number in each state.", "Which states each coverage is sold in."]],
    ["Corgi's real licenses", "Corgi lists its own licenses and insurers on corgi.com. This page doesn't replace that."],
  ] },
  complaints: { title: "Complaints", intro: "If we've let you down, tell us. We want to put it right.", parts: [
    ["How to complain", ["Send us a message and choose \"A complaint\". It goes to the top of the list.", "Say what happened, when, and what would put it right.", "You don't need any special words or forms."]],
    ["What a real company would promise", ["To say it has your complaint within 2 working days.", "To answer in full within 15 working days, or explain the delay.", "To give you a named person."]],
    ["If you're still unhappy", "In the US, each state has an insurance department that takes complaints about insurers. A real page would link to yours."],
  ] },
  security: { title: "Security", intro: "How accounts, payments and records are looked after here.", parts: [
    ["Payments", "Card details go straight to Stripe and never touch our servers. This site refuses live payment keys, so no real money can move."],
    ["Staff", ["Each person has their own account and password. Passwords are stored scrambled.", "A role limits what each person can do. The server checks it every time.", "Five wrong tries stops that login for 15 minutes."]],
    ["Records", "The database refuses edits to statements and history. A correction is always a new line."],
    ["Certificate links", "They can't be edited to show another policy. Anyone who has the link can open it."],
    ["What isn't finished", "Customer and broker sample accounts have no password. A real launch needs one, with a second step such as a code."],
    ["Found a problem?", "Tell us through the contact page. Please don't share it publicly first."],
  ] },
  accessibility: { title: "Accessibility", intro: "Everyone should be able to use this, however they use a computer.", parts: [
    ["What we do", ["Everything works with a keyboard.", "Text and buttons have strong contrast.", "Moving pictures stay still if your device asks for less motion.", "Pages work on a phone and when zoomed in."]],
    ["What we haven't done", "Nobody has formally tested it, and it hasn't been tried by people who use a screen reader every day."],
    ["If something doesn't work", "Tell us which page and what you were trying to do."],
  ] },
};
