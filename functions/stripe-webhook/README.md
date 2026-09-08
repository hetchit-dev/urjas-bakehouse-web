# `stripe-webhook`

The only route by which an order becomes paid.

Not the browser. Not the URL Stripe redirects the customer to. A `paymentStatus`
of `paid` in this database means Stripe sent a signature-verified event saying
so, and nothing else can put it there.

## Why the success redirect proves nothing

When a customer finishes paying, Stripe sends their browser to our
`success_url`. That establishes exactly one fact: a browser followed a link. The
address can be typed by hand, shared, bookmarked and revisited next week, and a
customer who abandoned payment reaches it as easily as one who completed it.
Meanwhile somebody whose payment succeeded may never arrive at all, because they
closed the tab on the train.

So the redirect is treated as navigation and nothing more. It lands on
`/checkout/processing`, which reads the order back from the database and waits
for whatever state *this function* has left it in.

## Events it handles

| Event | What it does |
| --- | --- |
| `checkout.session.completed` | Paid → `paymentStatus: paid`, `status: confirmed`. Completed but not yet paid (delayed methods) → `paymentStatus: processing`. |
| `checkout.session.async_payment_succeeded` | Same as above. |
| `checkout.session.async_payment_failed` | `paymentStatus: failed`. The order stays `pending_payment`. |
| `checkout.session.expired` | Releases the reserved stock and cancels the order. |
| `payment_intent.payment_failed` | `paymentStatus: failed`. |
| `charge.refunded` | `paymentStatus: refunded`; a **full** refund also sets `status: refunded`. |

Anything else is answered `200 OK` and ignored. A non-2xx tells Stripe to retry,
and retrying an event nobody will ever act on just fills the dashboard with
failures that mean nothing.

It reads `payment_status`, **not** the event name. `checkout.session.completed`
fires when the customer finishes the flow, which for a delayed payment method is
before any money has moved — treating "completed" as "paid" would confirm orders
that can still fail.

## Idempotency

Stripe retries any delivery that does not answer 2xx, with backoff, for up to
three days, and may deliver the same event more than once even when nothing
failed. Duplicate delivery is the normal case, not an edge one.

The event id is **claimed** in `webhook_events` before any work starts. The row
id is a SHA-256 of the event id, and `createRow` with an explicit id is exclusive
in Appwrite, so the second delivery loses the race and returns 200 having touched
nothing.

**The claim is a lock, not a receipt.** If the work then fails, the claim is
deleted, so Stripe's next retry gets to do it properly. A claim that survived a
failure would tell the retry "already handled" for a payment that was never
recorded — the worst outcome available.

## Stock

Stock is reserved when the order is created, not when it is paid for, so two
people cannot both buy the last cake while one of them is typing a card number.
The cost is a reservation to release when payment never happens, which is what a
session expiring means.

Three guards stop that from inventing inventory, because giving stock back twice
means selling something nobody can bake:

1. `webhook_events` — a duplicate delivery never reaches the handler.
2. `orders.stockReleasedAt` — set in the same transaction as the increments, so
   a release that already happened is visible on the order itself.
3. `order_items.stockTaken` — only lines that actually decremented a shelf give
   anything back. An untracked product took nothing and gets nothing.

And a **paid** order is never released, whatever event turns up saying otherwise.

A refund deliberately returns nothing to stock. A refund can happen days later,
after the thing was baked and handed over; whether anything is resellable is a
judgement for whoever issued it.

## Signature verification

`stripe.webhooks.constructEventAsync` over the **raw** request body. Anything
that parses and re-serialises the payload — even `JSON.parse` then
`JSON.stringify` — changes key order or whitespace and every signature fails, in
a way that looks exactly like a wrong secret.

A missing or bad signature is answered **400**, not 500, so Stripe stops rather
than retrying a message that will never be accepted. A forgery and a mismatched
secret are indistinguishable from in here, and both mean "do not act on this".

## Deploying

From the **repository root** (the CLI reads `appwrite.config.json` there):

```bash
appwrite push function --all --force
```

Runtime `node-22`, entrypoint `src/main.js`, build command `npm install`.

**Execute access is `any`** — Stripe's servers hold no Appwrite session. The
signature is the authentication; the ability to call the URL is not meant to be
a barrier.

### Environment variables

| Variable | Value |
| --- | --- |
| `APPWRITE_FUNCTION_API_ENDPOINT` | injected by Appwrite |
| `APPWRITE_FUNCTION_PROJECT_ID` | injected by Appwrite |
| `APPWRITE_API_KEY` | **required**, secret — `tables.read`, `documents.read`, `documents.write` |
| `APPWRITE_DATABASE_ID` | `bakehouse` |
| `STRIPE_SECRET_KEY` | **required**, secret |
| `STRIPE_WEBHOOK_SECRET` | **required**, secret — the `whsec_…` for *this* endpoint |

The signing secret is **per endpoint**. A test-mode endpoint and a live-mode one
have different ones, and using the wrong one fails every delivery with an
invalid signature.

Full walkthrough, including which events to subscribe to: `docs/STRIPE_SETUP.md`.

```bash
curl -s "https://<function-domain>/health"
# {"ok":true,"missing":[],"database":"bakehouse"}
```

## Layout

| File | What it is |
| --- | --- |
| `src/main.js` | Signature verification, the idempotency claim, and the dispatch table |
| `src/config.js` | Environment and limits |
| `src/orders.js` | The state transitions, and releasing reserved stock |
