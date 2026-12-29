# Corgi: policy administration (unofficial work trial demo)

A platform for managing commercial insurance policies, from first quote to final refund. Track 1, Policy administration, for the Corgi work trial.

Brokers issue a policy, change its coverage during the year and cancel it. Customers see what's covered and understand every charge, payment and refund.

Live demo: https://policy-admin-platform.vercel.app

Everything in it is made up: the businesses, brokers, prices and terms. It isn't a Corgi product or real insurance.

## Submission

| | |
|---|---|
| Track | Track 1, Policy administration |
| Live app | https://policy-admin-platform.vercel.app |
| Video | https://policy-admin-platform.vercel.app/demo.mp4 |
| Decision log | [DECISIONS.md](DECISIONS.md) |
| Sandbox evidence | [docs/EVIDENCE.md](docs/EVIDENCE.md) |

**Demo logins.** These are sample accounts, so none of them needs a password.

| Role | Open | Choose |
|---|---|---|
| Broker | [/signin?as=broker](https://policy-admin-platform.vercel.app/signin?as=broker) | Dana Ruiz |
| Customer | [/signin](https://policy-admin-platform.vercel.app/signin) | Amara Bello |
| Staff, read-only | [/signin?as=admin](https://policy-admin-platform.vercel.app/signin?as=admin) | Visitor |

Stripe test card: 4242 4242 4242 4242, any future date and any CVC.

## Five kinds of insurance

| Coverage | Basis | Starting annual rate |
|---|---|---|
| Commercial property | Cost to replace what's inside | 1.20% (1.30% without sprinklers) |
| General liability | Limit | 0.05% |
| Commercial auto | Vehicle value | 3.65% |
| Workers' compensation | Annual payroll | 1.50% |
| Cyber | Limit | 0.30% |

All rates are assumptions, and staff can change them under **Admin, Products**. One policy can hold any mix of them, and more than one vehicle.

## Three ways in

| Who | How | What they do |
|---|---|---|
| Customer | **Quote** on any public page, or **Login**, **Customer**, then Amara | Get a quote, buy, correct an effective date, add, change or remove coverage, file a claim, cancel, connect an AI assistant |
| Broker | **Login**, **Broker**, then Dana (owner), Leo (agent) or Priya (assistant) | Add clients, quote, issue, endorse and cancel policies, see commission, check eligibility by state |
| Staff | **Staff** at the bottom of any public page. **View the admin portal** needs no password and can't change anything | Track sales and premium, review referrals and backdated changes, send refunds, reconcile payments with Stripe, see who changed what, set where coverage can be sold |

Customer and broker accounts have no password, because they're samples. Staff do. What each account can see and do is checked on the server every time.

## How a quote works

A customer goes through business, coverage, limits, term, then the quote. A broker starts with the client's name, contact and address, or opens an existing client. No page shows a price before a quote has been rated.

There are three ways to a policy:

1. **The customer buys directly.** They select **Quote** on the public site, or log in, and pay.
2. **The broker invites the customer.** **Clients, Invite** sends a link. The customer completes the quote, accepts the terms and pays. They stay on that broker's client list.
3. **The broker does it for them.** **Clients, Add** completes the quote. The broker then emails it for the customer to buy, or issues the policy and the customer is billed.

Drag the rocket on the policy page to see the premium used and the refund on any day. Press Ctrl K on any portal page to search, or type "refund on Mar 3". Every line on a statement opens to its calculation. A test checks that each calculation adds up to the balance for every sample policy.

## Servicing a policy

| Task | Where | What happens |
|---|---|---|
| Certificate of insurance | **Policy, Documents** | Enter the certificate holder and choose **Issue**. Each certificate is kept in a register with who issued it and when. Its link always shows current coverage |
| Auto ID cards | **Policy, Documents** | One for each insured vehicle. Shown only when the policy has commercial auto |
| Cancellation | **Policy, Change policy** | Coverage ends on the chosen date, unearned premium becomes a refund for staff to approve, and issued certificates show the policy as canceled |
| After cancellation | **Quote** on the Policy page | A new quote starts from the last answers. The earlier policy, its statement and its claims stay available |

## Staff accounts

| Role | Can change |
|---|---|
| Owner | Everything, including people, approving rates, state rules and the sample data |
| Underwriter | Quotes, policies, claims and draft rates |
| Finance | Billing, refunds and reconciliation |
| Visitor | Nothing. They can look at every page |

To switch on staff login, set `STAFF_PASSWORD` (12 characters or more) where the site is hosted, then deploy again. The owner logs in with `STAFF_EMAIL`, or `owner@example.com` if that's empty. The owner adds everyone else under **Admin, People**. Changing the password logs the owner out everywhere.

## Changing rates

**Admin, Products** takes a rate change from draft to live without a developer: draft, review the impact, approve, and it takes effect today or on a chosen date.

- The test shows what five typical businesses would pay, and what today's customers would pay if they all renewed. It uses the same code as a real quote.
- An underwriter or the owner writes a change. Only the owner approves it. If one person did both, the history says so.
- In-force policies keep their rates, even when a limit changes. Completed quotes keep theirs for 30 days, unless the answers change. Coverage added later uses the current rate.
- Approved rate lists can't be edited. To go back, reuse an earlier list, which makes a new one.

## Terms, help and messages

Terms, policy wording, refunds, privacy, licensing, complaints, security and accessibility are at the bottom of every public page. The wording is a sample, in `lib/legal.ts`. Nobody can buy or issue a policy without ticking that the terms were agreed, and that yes is kept in the quote's history. Messages from **Contact** land in **Admin, Reviews**, complaints first.

## Try the test scenario

1. Log in as **Amara Bello**. The policy and the delivery van are already paid for.
2. Under **Change policy**, choose **Correct effective date**, then **Delivery van**, and pick a day one week earlier.
3. The premium changes as you click. Add the reason, confirm there were no losses, and save.
4. The first charge stays. The correction is a new line under it, with its own calculation. **Billing** shows both.

To see it from the broker's side, log in as **Dana Ruiz**, choose **Add**, enter the client, finish the quote and choose **Issue**. Then use the list under **Manage policy** to change or cancel it, email the balance, or issue a **Certificate of insurance**.

You can also buy a new policy, then move the start of the whole policy. Pay with Stripe's test card, 4242 4242 4242 4242.

## How the money works

- Annual premium = insured value × annual rate.
- Prorated premium = annual premium × days in force ÷ days in the original term, rounded to the cent once.
- Correction = premium due − premium billed. Moving an effective date never changes the daily rate.
- Limit change = a credit for the remaining days at the old limit + a charge for the same days at the new one. Removing coverage is the credit alone.
- Cancellation = earned premium − premium billed. No fee. The cancellation date itself isn't covered or charged.
- Balance = the sum of the statement. The database refuses edits to statement lines.

Example: property for $120,000 and a van worth $40,000 cost $1,440 + $1,460 = $2,900. Starting 7 days earlier adds $27.62 + $28.00 = $55.62.

## Rules worth knowing

- A quote becomes a policy when the customer pays, or when a broker issues it and the customer is billed. Other open quotes for that business then close.
- Broker assistants can prepare quotes, but can't issue, change or cancel.
- An email is a customer or a broker, never both.
- Limits can change from today onwards, never in the past. The last coverage can't be removed, only canceled.
- A prior claim refers the quote to an underwriter before it can be bought.
- A policy can start up to 30 days earlier than it was sold for. Moving a date into the past needs a no-loss statement, and admin sees it.
- A claim must fall inside the dates of that coverage.
- A sale stops if the state hasn't approved the insurer or the coverage, or if the broker has no valid license there. The state rules are made up.
- Policy, quote and admin history can't be edited. The database refuses it.

## A customer's own AI

**AI access** on the customer's Policy page makes a key for an assistant that supports MCP, at `/api/mcp`. It can read that customer's policy, statement and claims. If they allow it, it can also draft a claim, which waits on their **Claims** page until they check it and send it. It can't send, pay, change or cancel. We keep only a fingerprint of the key, and switching it off works at once.

## Integrations

| Service | What it does | Status |
|---|---|---|
| Stripe | Checkout, refunds, payment checks | Live in test mode. Live keys are refused |
| Resend | Emails when a balance or coverage changes | Live, sent to Resend's test inbox |

The sample policies' past payments are simulated and labelled that way. **Admin, Integrations** has the log and **Reconciliation** compares every payment with Stripe.

## Left out on purpose

- Passwords for customers and brokers, automatic renewal emails, paying claims, inviting broker staff, and paying out commission.
- Taxes, real state rules and the standard ACORD certificate.
- Stripe webhooks are built but not switched on. Payments are confirmed when the customer returns or opens their account.
- If Stripe reverses a refund after it succeeded, someone needs to check it by hand.

## Code map

| File | Job |
|---|---|
| `lib/pricing.ts`, `lib/quote.ts` | All prices. No database or clock, so the screen and the server share them |
| `lib/prices.ts` | Rate lists: draft, approve, go live |
| `lib/services.ts` | Changes to a policy or payment, each in one transaction |
| `lib/sales.ts` | Quotes, brokers, underwriting, claims and the sales funnel |
| `lib/session.ts`, `lib/staff.ts` | Who can see and change what |
| `lib/line.ts` | The days and amounts behind each calculation |
| `lib/help.ts` | Guides, common questions and help search |
| `lib/legal.ts`, `lib/desk.ts` | Terms, messages and page counts |
| `lib/operations.ts`, `lib/checks.ts` | Reconciliation |
| `tests/` | Run on every push |

Run it with Node 22.18 or later: `npm install`, `npm test`, `npm run dev`. With no `DATABASE_URL` it uses a local database. Settings are in `.env.example`.

Stack: Next.js, TypeScript, Postgres. Built with Claude. Decisions are in [DECISIONS.md](DECISIONS.md).
