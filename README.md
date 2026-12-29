# Corgi: policy administration (unofficial work trial demo)

A platform for managing commercial insurance policies, from first quote to final refund. Track 1, Policy administration, for the Corgi work trial.

Brokers issue a policy, change its cover during the year and cancel it. Customers see what's covered and understand every charge, payment and refund.

Live demo: https://policy-admin-platform.vercel.app

Everything in it is made up: the businesses, brokers, prices and terms. It isn't a Corgi product or real insurance.

## Five kinds of insurance

| Cover | Priced on | Yearly rate at the start |
|---|---|---|
| Commercial property | Cost to replace what's inside | 1.20% (1.30% without sprinklers) |
| General liability | Limit | 0.05% |
| Commercial auto | Vehicle value | 3.65% |
| Workers' compensation | Yearly payroll | 1.50% |
| Cyber | Limit | 0.30% |

All rates are assumptions, and staff can change them under **Admin, Products**. One policy can hold any mix of them, and more than one vehicle.

## Three ways in

| Who | How | What they do |
|---|---|---|
| Customer | **Get my price** on the front page, or **Log in**, **Customer**, then Amara | Get an instant quote, buy, correct a date, add, change or remove cover, claim, cancel, connect their own AI |
| Broker | **Log in**, **Broker**, then choose Dana (owner), Leo (agent) or Priya (assistant) | Quote for clients, issue policies, change or cancel them, see commission, check if they can sell in a state |
| Staff | **Staff** at the bottom of any public page. **Look around the admin portal** needs no password and can't change anything | See how the business is doing, see where sales stop, check risky quotes and backdated changes, send refunds, match payments with Stripe, see who changed what, set where you can sell |

The public pages follow Corgi's own journey: **Cover** (build a policy and see the price), **Brokers** (from quote to certificate) and **Claims** (what to do before you sign in).

Three things to try first:
- **The homepage.** Say what you do, or pick a business, and a typical year appears, priced by the same code as a real quote. Below it, three small example businesses each show a year of changes.
- **The day slider** on a policy. Slide to any day to see what's in force and how much of the money is used by then.
- **The live link** on a certificate. A landlord can open it without an account, and it shows whether the cover is in force that day.

Customer and broker accounts have no password, because they're samples. Staff do. What each account can see and do is checked on the server every time.

## The idea: a policy you can see

A policy is drawn as a stack across the year, one shade for each cover. Its length is days and its height is what a day costs, so its area is the money. A cover keeps its shade everywhere: homepage, quote, bill and staff dashboard. The same picture is on the homepage, in the quote, on the customer's page, and behind **Explain this** on every line of the bill. `lib/line.ts` works it out, and a test checks that the picture adds up to the bill for every sample policy.

Getting a price takes four questions. The price shows before any name or email. Guides, common questions and a search are under **Help**, for customers, brokers and staff.

## Staff accounts

| Role | Can change |
|---|---|
| Owner | Everything, including people, approving prices, state rules and the sample data |
| Underwriter | Quotes, policies, claims and draft prices |
| Finance | Bills, refunds and payment checks |
| Visitor | Nothing. They can look at every page |

To switch on staff login, set `STAFF_PASSWORD` (12 characters or more) where the site is hosted, then deploy again. The owner logs in with `STAFF_EMAIL`, or `owner@example.com` if that's empty. The owner adds everyone else under **Admin, People**. Changing the password signs the owner out everywhere.

## Changing a price

**Admin, Products** takes a price from idea to live without a developer: write it, test it, approve it, and it goes live today or on a chosen day.

- The test shows what five typical businesses would pay, and what today's customers would pay if they all renewed. It uses the same code as a real quote.
- An underwriter or the owner writes a change. Only the owner approves it. If one person did both, the history says so.
- Sold policies keep their price, even when an amount on them changes. Finished quotes keep theirs for the 30 days promised, unless the answers change. Cover added later uses the price that day.
- Approved price lists can't be edited. To go back, use an older list again, which makes a new one.

## Terms, help and messages

Terms, policy wording, refunds, privacy, licensing, complaints, security and accessibility are at the bottom of every public page. The wording is a sample, in `lib/legal.ts`. Nobody can buy or issue a policy without ticking that the terms were agreed, and that yes is kept in the quote's history. Messages from **Contact** land in **Admin, To check**, complaints first.

## Try the test scenario

1. Sign in as **Amara Bello**. The policy and the delivery van are already paid for.
2. Choose **A start date is wrong**, then **Delivery van**, and pick a day one week earlier.
3. The price changes as you click. Add the reason, confirm there were no losses, and save.
4. The first charge stays. The correction is a new line under it, with its own receipt. **Money** shows both.

To see it from the broker's side, log in as **Dana Ruiz**, choose **New quote**, answer the four questions, say who the client is and choose **Issue policy**. Then use **Change or remove cover**, **Add cover** and **Cancel** on the policy. **Email a payment link** sends the bill, and **Certificate** can carry a landlord's or lender's name.

You can also buy a new policy, then move the start of the whole policy. Pay with Stripe's test card, 4242 4242 4242 4242.

## How the money works

- Yearly price = insured value × yearly rate.
- Price for part of a year = yearly price × days covered ÷ days in the term it was sold for, rounded to the cent once.
- Correction = what the cover should cost − what has been billed for it. Moving a start date never changes the price per day.
- Changing an amount = a credit for the days the old amount won't run + a charge for the same days at the new one. Removing a cover is the credit alone.
- Cancelling = cost of the days used − what has been billed. No fee. The last day isn't covered or charged.
- What a customer owes = the sum of their statement. The database refuses edits to statement lines.

Example: property for $120,000 and a van worth $40,000 cost $1,440 + $1,460 = $2,900. Starting 7 days earlier adds $27.62 + $28.00 = $55.62.

## Rules worth knowing

- A quote becomes a policy when the customer pays, or when a broker issues it and the customer is billed. Other open quotes for that business then close.
- Broker assistants can prepare quotes, but can't issue, change or cancel.
- An email is a customer or a broker, never both.
- Amounts can change from today onwards, never in the past. The last cover can't be removed, only cancelled.
- A past claim sends the quote to an underwriter before it can be bought.
- A policy can start up to 30 days earlier than it was sold for. Moving a date into the past needs a no-loss statement, and admin sees it.
- A claim must fall inside the dates of that cover.
- A sale stops if the state hasn't approved the insurer or the cover, or if the broker has no valid license there. The state rules are made up.
- Policy, quote and admin history can't be edited. The database refuses it.

## A customer's own AI

**Your AI** in the customer portal makes a key for an assistant that supports MCP, at `/api/mcp`. It can read that customer's policy, bill and claims. If they allow it, it can also draft a claim, which waits on their **Claims** page until they check it and send it. It can't send, pay, change or cancel. We keep only a fingerprint of the key, and switching it off works at once.

## Integrations

| Service | What it does | Status |
|---|---|---|
| Stripe | Checkout, refunds, payment checks | Live in test mode. Live keys are refused |
| Resend | Emails when money or cover changes | Live, sent to Resend's test inbox |

The sample policies' past payments are simulated and labelled that way. **Admin, Integrations** has the log and **Money check** compares every payment with Stripe.

## Left out on purpose

- Passwords for customers and brokers, renewing online, paying claims, inviting broker staff, and paying out commission.
- Taxes, real state rules and the standard ACORD certificate.
- Stripe webhooks are built but not switched on. Payments are confirmed when the customer returns or opens their account.
- If Stripe reverses a refund after it succeeded, someone needs to check it by hand.

## Code map

| File | Job |
|---|---|
| `lib/pricing.ts`, `lib/quote.ts` | All prices. No database or clock, so the screen and the server share them |
| `lib/prices.ts` | Price lists: draft, approve, go live |
| `lib/services.ts` | Changes to a policy or payment, each in one transaction |
| `lib/sales.ts` | Quotes, brokers, underwriting, claims and the sales funnel |
| `lib/session.ts`, `lib/staff.ts` | Who can see and change what |
| `lib/line.ts` | The picture of the year |
| `lib/help.ts` | Guides, common questions and help search |
| `lib/legal.ts`, `lib/desk.ts` | Terms, messages and page counts |
| `lib/operations.ts`, `lib/checks.ts` | Money check |
| `tests/` | Run on every push |

Run it with Node 22.18 or later: `npm install`, `npm test`, `npm run dev`. With no `DATABASE_URL` it uses a local database. Settings are in `.env.example`.

Stack: Next.js, TypeScript, Postgres. Built with Claude. Decisions are in [DECISIONS.md](DECISIONS.md).
