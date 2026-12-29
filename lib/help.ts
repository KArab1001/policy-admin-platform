/** Everything here describes what this demo really does. When a screen changes, change its guide too. */
export const READERS = { customers: "Customers", brokers: "Brokers", staff: "Staff" } as const;
export type Reader = keyof typeof READERS;
export type Guide = { title: string; for: Reader; intro: string; steps: [string, string][]; go?: [string, string]; more?: string[] };
export const GUIDES: Record<string, Guide> = {
  "get-a-price": { title: "Get a price and buy", for: "customers", intro: "Four questions. You see the price before we ask your name.", steps: [
    ["Say what you do", "Type it in your own words, or pick the closest picture."],
    ["Tick what's true", "Each tick adds the cover it needs. Take off anything you don't want."],
    ["Put in the amounts", "A rough guess is fine. The price moves as you type."],
    ["Pick your state and first day", "Cover can start any day in the next 60 days."],
    ["Keep the price", "Tell us who it's for. We hold the price for 30 days."],
    ["Agree and pay", "Read the terms, tick the box and pay by card. Your certificate is ready once the payment goes through."]], go: ["Get my price", "/get-started"], more: ["read-my-bill", "prove-i-am-covered"] },
  "read-my-bill": { title: "Read your bill, line by line", for: "customers", intro: "Every line is a piece of your year. Its length is days. Its height is what a day costs.", steps: [
    ["Open Money", "The top shows what you owe now, or what we owe you."],
    ["Pick a line", "Tap \"Explain this\" on any charge, credit, payment or refund."],
    ["Look at the picture", "The bright part is the days that line is about. Stripes mean days given back."],
    ["Check the sum", "It's always the yearly price × days ÷ days in the year."],
    ["See what it's linked to", "A correction points to the charge it changed. A payment points to what it paid for. We never edit an old line."]], go: ["Open Money", "/cover/billing"], more: ["change-cover", "cancel-and-refunds"] },
  "change-cover": { title: "Change cover or fix a date", for: "customers", intro: "You always see the cost before you agree.", steps: [
    ["Open Cover", "Look for \"Something changed?\"."],
    ["Pick what's different", "Fix a start date, add cover such as a new van, or raise, lower or remove an amount."],
    ["Check the cost", "The screen shows what's added or given back, and for how many days."],
    ["Say why", "Your reason is kept with the change. If the new date is in the past, we also ask you to confirm that nothing was lost or damaged."],
    ["Pay or wait", "Money owed shows under Money, where you can pay it. Money owed to you is sent once staff check it."]], go: ["Open Cover", "/cover"], more: ["read-my-bill"] },
  "cancel-and-refunds": { title: "Cancel, and when the refund comes", for: "customers", intro: "Cancel on any day. There's no fee.", steps: [
    ["Open Cover, then \"I want to cancel\"", "Pick the first day you don't need cover."],
    ["See your refund first", "You pay for the days you used. The rest comes back."],
    ["Confirm", "Cover stops at the end of the day before the one you picked."],
    ["Staff send the refund", "It goes to the card you paid with. Banks often take 5 to 10 working days to show it."],
    ["Follow it", "Money shows the refund and whether it's been sent."]], go: ["Read the refund rules", "/legal/refunds"], more: ["read-my-bill"] },
  "make-a-claim": { title: "Make a claim", for: "customers", intro: "Make sure everyone is safe first. If someone is hurt or in danger, call 911.", steps: [
    ["Keep records", "Take photos and don't throw anything away."],
    ["Open Claims", "Pick the cover, the day it happened, and say what happened."],
    ["Give a rough cost", "You pay the first $1,000 of a property, vehicle or cyber claim."],
    ["Watch it move", "It goes from Reported, to In review, to Decided."],
    ["What this demo doesn't do", "It doesn't pay claims. It shows the decision only."]], go: ["Open Claims", "/cover/claims"], more: ["prove-i-am-covered"] },
  "prove-i-am-covered": { title: "Prove you're covered", for: "customers", intro: "Proof for a landlord, a client or a site manager.", steps: [
    ["Open Cover, then \"Prove I'm covered\"", "You can add the name of whoever asked."],
    ["Print it or send the link", "The link always shows today's cover, so they can check it themselves."],
    ["Have vehicles?", "There's a card for each one under Vehicle cards."],
    ["Can't see it?", "The certificate appears after your first payment arrives."]], go: ["Open Documents", "/cover/documents"] },
  "quote-for-a-client": { title: "Quote, send and issue", for: "brokers", intro: "Prepare it for them, or let them finish it.", steps: [
    ["Open New quote", "Answer four short questions about the business. The price and your commission build beside you."],
    ["Say who it's for", "Add the business, the owner and their email. They log in with that email."],
    ["Send it", "Your client gets an email and can buy it themselves."],
    ["Or issue it", "Confirm they agreed to the terms. Cover starts now and they get the bill."],
    ["Assistants", "They can prepare quotes. An agent or the owner has to issue them."]], go: ["New quote", "/broker/new"], more: ["change-for-a-client", "stopped-sale"] },
  "change-for-a-client": { title: "Change or cancel for a client", for: "brokers", intro: "Same steps as the client, and your name goes on the record.", steps: [
    ["Open the client, then their policy", "The buttons are under the picture of their year."],
    ["Make the change", "You see the cost or refund before you save."],
    ["Tell your client", "The change starts straight away, so agree it with them first."],
    ["Your commission", "You earn 10% of what the client pays. If they get a refund, your share of it comes off."]], go: ["Your clients", "/broker"] },
  "stopped-sale": { title: "When a sale is stopped", for: "brokers", intro: "Two things have to be true: the cover is approved in that state, and you hold a license there.", steps: [
    ["Check first", "\"Can I sell this?\" tells you before you start a quote."],
    ["Read the reason", "It says which part failed: the state, the cover or the license."],
    ["License out of date?", "Renew it, then ask staff to update the date."],
    ["Cover not approved?", "Nobody can sell it there yet. Leave it out or tell the client."]], go: ["Can I sell this?", "/broker/sell"] },
  "roles": { title: "Log in, and what each role can do", for: "staff", intro: "Everyone can look. Only some can change.", steps: [
    ["Log in", "Use the Staff link at the bottom of the site."],
    ["Know your role", "Underwriters handle quotes, policies and claims. Finance handles bills and refunds. The owner can do everything."],
    ["Add someone", "The owner opens People, adds them and gets a password that's shown once."],
    ["Someone left?", "Switch them off under People. They're signed out straight away."]], go: ["Open People", "/admin/people"] },
  "change-a-price": { title: "Change a product's price", for: "staff", intro: "Write it, test it, approve it, and it goes live. No developer needed.", steps: [
    ["Open Products", "The first table shows today's prices."],
    ["Type the new price", "Each one is a yearly percentage of the amount covered. The test beside it moves as you type."],
    ["Read the test", "See what five typical businesses would pay, and what today's customers would pay if they all renewed."],
    ["Save the draft", "Say why. Customers see nothing yet."],
    ["The owner approves it", "Pick today or a day in the next 90. It goes live by itself on that day."],
    ["Who isn't affected", "Policies already sold keep their price. So do quotes, for the 30 days we promised, unless someone changes their answers."],
    ["Changed your mind?", "Use \"Use these prices again\" on an older list. It starts a new draft."]], go: ["Open Products", "/admin/products"], more: ["states-and-licenses", "who-changed-what"] },
  "risky-quotes": { title: "Approve a risky quote", for: "staff", intro: "A past claim stops a quote until a person looks at it.", steps: [
    ["Open To check", "Quotes with a past claim are at the top."],
    ["Look at the business", "Check the trade, the amounts and the price."],
    ["Approve or decline", "The customer can buy it as soon as you approve. Your name is kept with the decision."],
    ["Past start dates", "The same page lists cover moved into the past. Check the reason they gave, then mark it as checked."]], go: ["Open To check", "/admin/checks"] },
  "send-a-refund": { title: "Send a refund and check it", for: "staff", intro: "You need to be the owner or in finance.", steps: [
    ["Open the policy", "\"To give back\" shows the amount, and the yellow box says why."],
    ["Send refund", "It goes back to the card they paid with."],
    ["Check it arrived", "Money check compares our records with Stripe, line by line."],
    ["Something doesn't match?", "It's at the top in red. If we're only missing the record, use \"Record it\"."]], go: ["Open Money check", "/admin/money"] },
  "states-and-licenses": { title: "States, licenses and stopped sales", for: "staff", intro: "These rules decide what can be sold and where.", steps: [
    ["Open Compliance", "See which covers are approved in each state."],
    ["Change a rule", "It applies to the next sale. Policies already sold don't change."],
    ["Update a license", "Set the date a broker's license runs out. After it, their sales there stop."],
    ["See what was stopped", "Every stopped sale is listed with the reason."]], go: ["Open Compliance", "/admin/compliance"] },
  "who-changed-what": { title: "Find who changed what", for: "staff", intro: "Nothing in the history can be edited, even by the owner.", steps: [
    ["Open Activity", "The newest change is first."],
    ["Narrow it down", "Pick customers, brokers, staff or AI, or search a name or policy."],
    ["Download it", "You get a file that opens in any spreadsheet."]], go: ["Open Activity", "/admin/activity"] },
};
export type Faq = { q: string; a: string; topic: "Buying" | "Money" | "Changes and claims"; guide?: string };
export const FAQS: Faq[] = [
  { topic: "Buying", q: "Which cover do I need?", a: "Tick what's true about your business and we suggest it. A shop usually needs property and liability. Staff means workers' compensation. A work vehicle means commercial auto.", guide: "get-a-price" },
  { topic: "Buying", q: "When does cover start?", a: "On the day you pick, once your payment goes through. That can be today or up to 60 days ahead.", guide: "get-a-price" },
  { topic: "Buying", q: "What isn't covered?", a: "Floods, earthquakes, and wear and tear. Anything outside the covers you picked isn't covered either. The policy wording lists it cover by cover.", guide: "get-a-price" },
  { topic: "Buying", q: "Why do you ask for payroll?", a: "Workers' compensation pays lost wages, so its price follows what you pay your staff.", guide: "get-a-price" },
  { topic: "Buying", q: "Can I pay monthly?", a: "Not in this demo. You pay for the year, and get the unused days back if you cancel.", guide: "cancel-and-refunds" },
  { topic: "Money", q: "Why did my price change?", a: "Because the cover, its amount or its dates changed. Open Money and tap \"Explain this\" to see which days it's about.", guide: "read-my-bill" },
  { topic: "Money", q: "Why is there a second charge?", a: "Something was added after your first bill, such as a van or an earlier start date. We never change the first bill. The difference goes on a new line.", guide: "read-my-bill" },
  { topic: "Money", q: "How is a refund worked out?", a: "Yearly price × days used ÷ days in the year is what you owe. Anything you've paid above that comes back. There's no fee.", guide: "cancel-and-refunds" },
  { topic: "Money", q: "When will my refund arrive?", a: "Staff check it, then send it to your card. Banks often take 5 to 10 working days to show it. Money says when it's been sent.", guide: "cancel-and-refunds" },
  { topic: "Money", q: "What is a deductible?", a: "The part of a claim you pay yourself. Here it's the first $1,000 of a property, vehicle or cyber claim.", guide: "make-a-claim" },
  { topic: "Money", q: "What if I miss a payment?", a: "Cover doesn't start until the first payment goes through, unless your broker issued it. After that, anything you owe stays under Money until you pay. This demo doesn't add fees or stop cover for it.", guide: "read-my-bill" },
  { topic: "Changes and claims", q: "Can I move my start date?", a: "Yes, even after you've paid. You see the cost or the refund before you agree.", guide: "change-cover" },
  { topic: "Changes and claims", q: "Can I cancel any day?", a: "Yes. You pay for the days you used and get the rest back.", guide: "cancel-and-refunds" },
  { topic: "Changes and claims", q: "How long does a claim take?", a: "This demo makes no promise about time and doesn't pay claims. You can see each step under Claims as staff move it along.", guide: "make-a-claim" },
  { topic: "Changes and claims", q: "How do I complain?", a: "Send us a message and choose \"A complaint\". Complaints go to the top of the list." },
];
/** Finds guides and answers that share words with what someone typed. */
const SKIP = new Set("a an and are can do does how i in is it my of on or the to what when why will your you for with".split(" "));
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter((w) => w.length > 1 && !SKIP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));
export function search(text: string) {
  const want = [...new Set(words(text))];
  if (!want.length) return [];
  const score = (title: string, body: string) => { const t = words(title), b = words(body); return want.reduce((n, w) => n + (t.some((x) => x.startsWith(w)) ? 3 : b.some((x) => x.startsWith(w)) ? 1 : 0), 0); };
  return [...FAQS.map((f) => ({ title: f.q, text: f.a, href: f.guide ? `/help/${f.guide}` : "/contact?about=A%20complaint", n: score(f.q, f.a) })),
    ...Object.entries(GUIDES).map(([k, g]) => ({ title: g.title, text: `Guide for ${READERS[g.for].toLowerCase()}. ${g.intro}`, href: `/help/${k}`, n: score(g.title, g.intro + g.steps.flat().join(" ")) }))]
    .filter((x) => x.n >= Math.ceil(want.length / 2)).sort((a, b) => b.n - a.n).slice(0, 6);
}
