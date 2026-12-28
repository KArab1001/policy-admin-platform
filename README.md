# Poise

Insurance for beauty studios, from first quote to final refund. Track 1, Policy administration, for the Corgi work trial.

Live demo: https://policy-admin-platform.vercel.app

Everything in it is made up: the studios, brokers, prices and terms. It isn't a Corgi product or real insurance.

## Three ways in

| Who | How | What they do |
|---|---|---|
| Customer | **Get started** on the front page, or **Log in**, **Customer**, then Amara | Get a price, buy, correct a date, add equipment, claim, cancel |
| Broker | **Log in**, **Broker**, then choose Dana (owner), Leo (agent) or Priya (assistant) | Quote for clients, finish the ones who stopped, see commission |
| Admin | **Log in**, then **Admin** | See where sales stop, check risky quotes and backdated changes, send refunds, match payments with Stripe |

There are no passwords, because every account is fictional. What each account can see is still checked on the server.

## Try the test scenario

1. Sign in as **Amara Bello**. Her policy and her laser are already paid for.
2. Choose **A start date is wrong**, then **Laser machine**, and pick a day one week earlier.
3. The price changes as you click. Add the reason, confirm there were no losses, and save.
4. The first charge stays. The correction is a new line under it, with its own receipt. **Billing** shows both.

You can also buy a new policy, then move the start of the whole policy. Pay with Stripe's test card, 4242 4242 4242 4242.

## How the money works

- Yearly price = insured value × yearly rate.
- Price for part of a year = yearly price × days covered ÷ days in the term it was sold for, rounded to the cent once.
- Correction = what the cover should cost − what has been billed for it. Moving a start date never changes the price per day.
- Cancelling = cost of the days used − what has been billed. No fee. The last day isn't covered or charged.
- What a customer owes = the sum of their statement. The database refuses edits to statement lines.

Example: property for $120,000 and a laser for $40,000 cost $1,440 + $1,460 = $2,900. Starting 7 days earlier adds $27.62 + $28.00 = $55.62.

Rates, all assumptions: property 1.20% (1.30% without sprinklers), equipment 3.65%, extra stock 0.80%, lost income 0.40%, general liability 0.05% of $1 million, umbrella 0.03% of $1 million.

## Rules worth knowing

- A quote becomes a policy only when it's paid. Other open quotes for that studio then close.
- An email is a customer or a broker, never both.
- Umbrella can only be added on top of general liability.
- A past claim sends the quote to an underwriter before it can be bought.
- A policy can start up to 30 days earlier than it was sold for. Moving a date into the past needs a no-loss statement, and admin sees it.
- A claim must fall inside the dates of that cover.

## Integrations

| Service | What it does | Status |
|---|---|---|
| Stripe | Checkout, refunds, payment checks | Live in test mode. Live keys are refused |
| Resend | Emails when money or cover changes | Live, sent to Resend's test inbox |

The sample policies' past payments are simulated and labelled that way. **Admin, Integrations** has the log and **Money check** compares every payment with Stripe.

## Left out on purpose

- Passwords, renewing online, paying claims, inviting broker staff, and paying out commission.
- Taxes, state-by-state rules and the standard ACORD certificate.
- Stripe webhooks are built but not switched on. Payments are confirmed when the customer returns or opens their account.
- If Stripe reverses a refund after it succeeded, someone needs to check it by hand.

## Code map

| File | Job |
|---|---|
| `lib/pricing.ts`, `lib/quote.ts` | All prices. No database or clock, so the screen and the server share them |
| `lib/services.ts` | Changes to a policy or payment, each in one transaction |
| `lib/sales.ts` | Quotes, brokers, underwriting, claims and the sales funnel |
| `lib/session.ts` | Who can see and change what |
| `lib/operations.ts`, `lib/checks.ts` | Money check |
| `tests/` | Run on every push |

Run it with Node 22.18 or later: `npm install`, `npm test`, `npm run dev`. With no `DATABASE_URL` it uses a local database. Settings are in `.env.example`.

Stack: Next.js, TypeScript, Postgres. Built with Claude. Decisions are in [DECISIONS.md](DECISIONS.md).
