/** The version people agree to. Change it whenever the wording changes, so each yes points at the right words. */
export const TERMS = "sample 3, 29 Dec 2026";
export type Doc = { title: string; intro: string; parts: [string, (string | string[])][] };
/** Sample wording. The facts about how this demo behaves are true and should be kept true. */
export const DOCS: Record<string, Doc> = {
  terms: { title: "Terms of use", intro: "Terms for using this site and purchasing coverage through it.", parts: [
    ["Who we are", "This is a work trial demo of a policy platform for Corgi. It doesn't sell real insurance, and no policy issued here provides coverage."],
    ["Accounts", ["Use fictional details only. Customer and broker accounts have no password, so anyone with the email address can open them.", "Report account errors through the contact page."]],
    ["Accuracy of information", "Premium is based on the information provided. Incorrect or outdated information can affect the premium or a claim decision."],
    ["Payment", ["The full premium is shown before payment.", "Card payments are processed by Stripe in test mode. Use Stripe's test card, never a real card.", "Coverage doesn't begin if payment fails."]],
    ["Changes and cancellation", "A policy can be changed or canceled on any day. The additional premium or refund is shown before you confirm. See Cancellation and refunds."],
    ["Disputes", "See Complaints."],
  ] },
  policy: { title: "Policy wording", intro: "Coverage, exclusions and policyholder duties.", parts: [
    ["Commercial property", ["Covered: fire, smoke, theft and burst pipes, for contents, stock and equipment.", "Not covered: flood, earthquake, wear and tear, and the building itself."]],
    ["General liability", ["Covered: third-party bodily injury and property damage.", "Not covered: injuries to your own employees."]],
    ["Commercial auto", ["Covered: collision, theft and physical damage to scheduled vehicles.", "Not covered: vehicles not listed on the policy."]],
    ["Workers' compensation", ["Covered: medical expenses and lost wages for work-related injuries.", "Not covered: injuries outside of work."]],
    ["Cyber", ["Covered: breach response and data recovery after an attack or leak.", "Not covered: hardware replacement for wear or age."]],
    ["Deductible", "$1,000 per claim on commercial property, commercial auto and cyber. On a $9,000 loss, the policy pays $8,000."],
    ["Policy period", "A loss is covered only if it occurs while the coverage is in force. The cancellation date itself is not covered and is not charged."],
    ["Policyholder duties", ["Report changes to property values, vehicles or payroll.", "Report a loss promptly, and keep photos and receipts.", "Don't admit liability or agree to a payment before contacting Corgi."]],
  ] },
  refunds: { title: "Cancellation and refunds", intro: "A policy can be canceled on any day. Unearned premium is refunded pro rata.", parts: [
    ["Calculation", "Earned premium is the annual premium × days in force ÷ days in the term. Anything billed above that is refunded. There is no cancellation fee."],
    ["Example", "Annual premium of $1,460, canceled after 100 days. Earned premium is $400.00, so $1,060.00 is refunded."],
    ["Timing", "Refunds are reviewed, then sent to the original card. Banks typically post them within 5 to 10 business days. Billing shows the date sent."],
    ["Removed or reduced coverage", "Calculated the same way. Unearned premium at the previous limit is credited, and any new limit is charged for the same days."],
    ["Outstanding balance", "If you cancel before paying, you owe the earned premium only."],
  ] },
  privacy: { title: "Privacy", intro: "Information collected, how it is used and how to request deletion.", parts: [
    ["Information collected", ["Business name, contact name, email, address and coverage details.", "Quotes, policy changes, claims, claim photos, payments and messages.", "Card numbers are handled by Stripe and never stored here."]],
    ["Use", "To rate coverage, administer policies, respond to messages and keep an audit trail."],
    ["Cookies", "One login cookie, which lasts 7 days, or 12 hours for staff. No advertising or tracking cookies. Quote details stay in the browser tab until the quote is saved."],
    ["Analytics", "Daily page view counts, not linked to a person, device or IP address."],
    ["Abuse prevention", "A hashed IP address is kept for about a day after a contact message or staff login attempt."],
    ["Service providers", ["Stripe processes payments and Resend sends email, both in test mode.", "Vercel hosts the site."]],
    ["AI access", "A connected assistant can read the policy, billing and claims until its key is revoked."],
    ["Deletion", "Staff and reviewers can view customer records in this demo, so use fictional details only. Request deletion through the contact page. Sample data is also reset periodically, which deletes customer entries except messages and the staff activity log."],
  ] },
  licensing: { title: "Licensing", intro: "Producer, carrier and state licensing.", parts: [
    ["This demo", "No licensed producer or carrier is behind the policies on this site. States, approvals and broker licenses are sample data."],
    ["Eligibility checks", ["The coverage must be approved in the state.", "The broker must hold a current license in that state.", "If either is missing, the sale is blocked and logged for staff."]],
    ["Required in production", ["The insurer's legal name and registration number.", "The seller's license number in each state.", "The states where each coverage is available."]],
    ["Corgi licensing", "Corgi publishes its licenses and carriers on corgi.com."],
  ] },
  complaints: { title: "Complaints", intro: "How to submit a complaint and what to expect.", parts: [
    ["Submit a complaint", ["Use the contact page and select \"Complaint\". Complaints are handled first.", "Include what happened, the date and the resolution you are seeking."]],
    ["Response times in production", ["Acknowledgment within 2 business days.", "A full response within 15 business days, or an explanation of the delay.", "A named contact."]],
    ["Escalation", "Unresolved complaints can be filed with your state's department of insurance."],
  ] },
  security: { title: "Security", intro: "How accounts, payments and records are protected.", parts: [
    ["Payments", "Card details go directly to Stripe and never reach this site's servers. Live payment keys are rejected, so no real money can move."],
    ["Staff", ["Individual accounts with hashed passwords.", "Role-based permissions, enforced on the server.", "Five failed attempts lock the login for 15 minutes."]],
    ["Records", "Statement and history entries can't be edited in the database. Corrections post as new lines."],
    ["Certificate links", "Links are signed, so they can't be altered to show another policy. Anyone with the link can open it."],
    ["Known limitation", "Customer and broker sample accounts have no password. Production requires passwords and multi-factor authentication."],
    ["Report a vulnerability", "Use the contact page before any public disclosure."],
  ] },
  accessibility: { title: "Accessibility", intro: "Accessibility features and known gaps.", parts: [
    ["Supported", ["Full keyboard navigation.", "Text and buttons meet WCAG AA contrast.", "Animation is off when the device requests reduced motion.", "Pages work on a phone and when zoomed in."]],
    ["Not yet done", "No formal audit, and no testing with regular screen reader users."],
    ["Report an issue", "Use the contact page. Include the page and the task."],
  ] },
};
