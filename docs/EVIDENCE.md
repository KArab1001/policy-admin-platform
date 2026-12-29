# Sandbox integration evidence

Captured from the [live app](https://policy-admin-platform.vercel.app) on 29 December 2026. Both services run in test mode, and the app refuses live Stripe keys.

## One payment, start to finish

Nia Brooks renews the Crown Builders policy and pays with a Stripe test card.

| Time (UTC) | Service | Action | Status | Reference |
|---|---|---|---|---|
| 17:29:42 | Stripe | Checkout session created, $8,467.50 | pending | `cs_test_a0qVa0oPJvETDVZAXwqaVq1YHDbPsIOnch0sz3W0kL9K8wKf2LCOuebV09` |
| 17:30:54 | Stripe | Payment confirmed, $8,467.50 | succeeded | `pi_3Us4EZP1JbkSLP5N1j4YS7eq` |
| 17:30:54 | Resend | Email, "Payment received" | accepted | `01a2c2da-e0b0-7518-9f30-23ca6e97b8db` |

The renewal is confirmed only after Stripe reports the payment.

## Event log

![Integrations page with the Stripe and Resend event log](evidence/integrations.png)

## Reconciliation

The app asks Stripe for the payment and compares it with its own record. The seven older payments belong to the sample data. They're simulated, and checked against our own records.

![Reconciliation page showing the Stripe payment matching](evidence/reconciliation.png)

## See it live

Open the [staff login](https://policy-admin-platform.vercel.app/signin?as=admin), choose **Visitor** (no password, read-only), then **Integrations** or **Reconciliation**.

## Not shown here

Refunds go through Stripe's refund API, but this log doesn't include a refund in the sandbox. Emails go to Resend's test inbox.
