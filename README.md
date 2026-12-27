# The Insured

**Beauty is in the eye of the insured.**

Track 1: Policy administration, for the Corgi work trial.

The Insured is property and equipment insurance for beauty studios. A broker issues, changes, corrects and cancels policies. The studio owner sees her cover and can open a receipt behind every dollar.

## Try the test scenario

1. Choose **Open the broker desk**, then **Amara Skin Studio**. Her policy and laser cover are already paid.
2. In **Rewind**, move the laser's start date one week earlier. The new price shows before anything is saved.
3. Add a reason and save. The original charge stays; the correction is a new line linked to it.
4. Choose **Switch role**, then **Open my studio**. Amara sees what she owes and why. Tap the correction for its receipt.

No password is needed for either role. **Reset demo data** on the broker desk returns to the start.

## How the money works

- Yearly premium = insured value × yearly rate. Rates are assumptions: studio property 1.20%, lasers and devices 3.65%, extra stock 0.80%.
- Charge = yearly premium × days covered ÷ days in the term, rounded to the cent once at the end.
- Correction = the right charge − what has been billed for that cover so far.
- Cancellation = the cost of days used − what has been billed. No fee. The cancellation day itself is not charged.
- Balance = the sum of the ledger. The database rejects edits to ledger lines, so mistakes are fixed with new lines.

Example: a $40,000 laser costs $1,460 a year, which is $4 a day in a 365-day term. Starting 7 days earlier adds $28.

## Integrations

| Service | With a test key | Without a key |
|---|---|---|
| Stripe | Test-mode Checkout, refunds and signed webhooks. Live keys are refused. | Simulated checkout, labelled in the app |
| Resend | Emails sent to Resend's test inbox | Recorded as "not sent" |

The **Integrations** page shows which mode each service is in, with a log. Payments in the sample data are always simulated.

## Simplified or left out

- Roles are chosen without a password because this is a public demo. Role and studio access are still checked on the server.
- One policy term, no renewals, claims, commissions, taxes or instalments.
- Dates use UTC.
- A cancelled policy cannot be reopened or corrected.
- A refund that Stripe reports as failed after first succeeding needs manual review.

## Run it

Node 22.18 or later. `npm install`, `npm test`, `npm run dev`. See `.env.example` for settings. With no `DATABASE_URL`, it uses a local database file.

Stack: Next.js, TypeScript, Postgres. Built with Claude. Decisions are in [DECISIONS.md](DECISIONS.md).
