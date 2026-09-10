# Stripe — exact configuration steps

Payments for Urja's Bakehouse use **Stripe Checkout**: a session created
server-side, and a redirect to a page Stripe hosts.

**There is no Stripe code in the browser.** No `@stripe/stripe-js`, no card
field, no publishable key — not even that one. The site's entire involvement is
`window.location.assign(url)`. That keeps card numbers off our pages, keeps PCI
scope with Stripe, and means the only Stripe credentials that exist anywhere are
two secrets, both of which live in an Appwrite Function's environment.

> **Never put a Stripe key in a `VITE_` variable, in `.env.local`, or in this
> repository.** Anything prefixed `VITE_` is compiled into the JavaScript bundle
> and is readable by anyone who opens the site. A secret key there can charge
> cards, issue refunds and read every customer record you have.
>
> `.env.example` carries a `VITE_STRIPE_PUBLISHABLE_KEY` line left over from an
> earlier plan. **It is not used and should stay empty.** Checkout needs nothing
> from the browser.

Everything below is in **test mode** first. Nothing here touches real money
until §7.

---

## 1. Create the Stripe account

1. Sign up at <https://dashboard.stripe.com/register>.
2. Set the country to **Canada** and the default currency to **CAD**. The
   currency on each order comes from `site_settings.currency` (default `CAD`),
   and Stripe must be able to settle in it.
3. You can complete this entire guide before the account is activated for live
   payments. Test mode works immediately.

Leave the dashboard's **Test mode** toggle **on** for §2 to §6.

---

## 2. Get the secret key

**Developers → API keys** (test mode).

| Key | Starts with | Where it goes |
| --- | --- | --- |
| Publishable key | `pk_test_…` | **Nowhere.** This site does not use it. |
| Secret key | `sk_test_…` | Both Appwrite Functions, as `STRIPE_SECRET_KEY` |

Click **Reveal test key** and copy the secret key. Treat it like a password: it
can charge cards.

---

## 3. Tell the checkout function about Stripe

The `create-order` function creates the payment session. From the repository
root:

```bash
appwrite functions create-variable --function-id create-order \
  --variable-id 'unique()' --key STRIPE_SECRET_KEY --value 'sk_test_…' --secret

appwrite functions create-variable --function-id create-order \
  --variable-id 'unique()' --key SITE_URL --value 'https://your-site.example'
```

`SITE_URL` is where Stripe returns the customer to. It must be an **absolute
URL** on the real site — Stripe rejects a relative one, and a wrong one strands
people on a payment page with no way home. For local development that is
`http://localhost:5173`.

**Both are required for card payment.** With either missing, the function
reports `payments: pay_at_pickup` on `/health`, the checkout page offers paying
at the counter, and a browser that asks to pay by card anyway is **refused** —
not quietly downgraded. Somebody turning up to collect a cake they believe they
have already paid for is worse than an order that did not go through.

### Setting a variable is not enough — redeploy

**A function that is already running keeps the environment it started with.**
Adding or changing a variable does not reach it; `/health` will go on reporting
the old answer, and you will conclude the key is wrong when it is fine. Push the
functions again after any variable change:

```bash
appwrite push function --all --force     # from the repository root
```

This costs about twenty seconds and is the difference between `payments:
pay_at_pickup` and `payments: stripe`.

Confirm:

```bash
curl -s "https://<create-order-domain>/health"
# {"ok":true,…,"payments":"stripe"}
```

---

## 4. Deploy the webhook function

It must exist before Stripe can be pointed at it.

```bash
appwrite push function --all --force     # from the repository root
```

Then set its Appwrite variables (the Stripe ones come in §6):

```bash
appwrite functions create-variable --function-id stripe-webhook \
  --variable-id 'unique()' --key APPWRITE_API_KEY --value '<key>' --secret
appwrite functions create-variable --function-id stripe-webhook \
  --variable-id 'unique()' --key APPWRITE_DATABASE_ID --value bakehouse
appwrite functions create-variable --function-id stripe-webhook \
  --variable-id 'unique()' --key STRIPE_SECRET_KEY --value 'sk_test_…' --secret
```

Note its domain — Appwrite prints it on deploy, and it is on the function's
**Domains** tab. It looks like `https://<id>.appwrite.network`.

---

## 5. Create the webhook endpoint in Stripe

**Developers → Webhooks → Add endpoint** (test mode).

- **Endpoint URL:** the webhook function's domain, with no path:
  `https://<id>.appwrite.network`
- **Description:** `Urja's Bakehouse — order payment state`
- **Events to send:** select exactly these six.

| Event | Why it is needed |
| --- | --- |
| `checkout.session.completed` | The one that marks an order paid. |
| `checkout.session.async_payment_succeeded` | Delayed methods settling later. |
| `checkout.session.async_payment_failed` | Delayed methods failing later. |
| `checkout.session.expired` | Releases the stock an abandoned checkout was holding. |
| `payment_intent.payment_failed` | Records a declined card. |
| `charge.refunded` | Marks an order refunded. |

**Do not select "all events".** Every unhandled delivery is work the function
does for nothing, and on a plan with an execution quota that is a real cost.
Anything unrecognised is answered `200 OK` and ignored, so nothing breaks — it is
simply waste.

`checkout.session.expired` is the one people leave out. Without it, stock
reserved by somebody who wandered off mid-payment is never given back, and the
shop quietly runs out of things it has plenty of.

---

## 6. Copy the signing secret

On the endpoint you just created: **Signing secret → Reveal**. It starts
`whsec_…`.

```bash
appwrite functions create-variable --function-id stripe-webhook \
  --variable-id 'unique()' --key STRIPE_WEBHOOK_SECRET --value 'whsec_…' --secret
```

This is what tells a real Stripe delivery from anybody on the internet who knows
the URL. Without it, marking orders paid would be a public endpoint.

**It is per endpoint.** The test endpoint and the live one have different signing
secrets. Using the wrong one fails every delivery with `invalid signature`, which
looks identical to a forgery — because from inside the function it is.

Then **redeploy** — see §3. A variable added to a running function does not
reach it until the next push.

Confirm:

```bash
curl -s "https://<webhook-domain>/health"
# {"ok":true,"missing":[],"database":"bakehouse"}
```

`ok: false` lists the missing variables by name and never their values.

---

## 6a. What is configured right now

The test-mode sandbox is wired up and verified. Recorded here so nobody wonders
whether a step was skipped:

| Thing | Value |
| --- | --- |
| Stripe account | `acct_1UDStk2NNqSMIliD` — "Urja's Bakehouse sandbox", CA, default currency CAD |
| Webhook endpoint | `we_1UDT0x2NNqSMIliDHZnUGrAD` → `https://6aa045b60006d90a4020.appwrite.network`, enabled, the six events above |
| `create-order` | `STRIPE_SECRET_KEY` (secret), `SITE_URL` |
| `stripe-webhook` | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (both secret) |

**`SITE_URL` is `http://localhost:5173`.** That is correct for developing against
the test sandbox and wrong for anything else: it is where Stripe sends the
customer after paying, so on a deployed site a real customer would be returned to
a machine that is not theirs and see nothing. Change it at deploy — §8.

The signing secret was read once at creation and stored straight into the
function variable. Stripe will show it again under **Reveal**; it is not written
down anywhere in this repository.

---

## 7. Test it end to end

### With real test cards

1. Add something to the basket and go to `/checkout`.
2. Fill the form and press **Pay**. You land on Stripe's page.
3. Pay with `4242 4242 4242 4242`, any future expiry, any CVC, any postal code.
4. You return to `/checkout/processing`, which waits for the webhook, then shows
   the confirmation.

Cards worth trying, all from Stripe's published test set:

| Number | What happens |
| --- | --- |
| `4242 4242 4242 4242` | Succeeds. |
| `4000 0000 0000 0002` | Declined — you should land on the payment-failure screen with the order intact and payable. |
| `4000 0025 0000 3155` | Requires 3-D Secure authentication. |

### Checking the honest bits

These are the behaviours worth proving, because they are the ones a naive
implementation gets wrong:

- **Type the success URL by hand without paying.** Copy
  `/checkout/processing?order=…&t=…` from a real attempt, abandon the payment,
  then visit it. The page must **not** say the order is confirmed — it says the
  order is not paid for yet and offers to pay. If it congratulates you, the
  redirect is being trusted as proof and that is a bug.
- **Replay a webhook.** Stripe's dashboard has **Resend** on any delivery. Resend
  a `checkout.session.completed`. The response is `{"ok":true,"duplicate":true}`
  and nothing on the order changes — including `confirmedAt`.
- **Let a session expire.** Start a payment, close the tab, and wait an hour
  (`LIMITS.checkoutSessionMinutes`). The `checkout.session.expired` delivery must
  cancel the order and put the stock back. Check the product's stock before and
  after.

### With the Stripe CLI (faster)

```bash
brew install stripe/stripe-cli/stripe
stripe login
stripe trigger checkout.session.completed
```

`stripe trigger` sends a synthetic event to your configured endpoints. It carries
no `client_reference_id` for a real order, so the function answers 200 and logs
that it found no order — which is itself the correct behaviour, and confirms the
signature check and routing are working.

To watch real deliveries: **Developers → Webhooks → your endpoint → Events**.
Each shows the payload, the response, and any retries.

---

## 8. Going live

Do this only once the Stripe account is activated for payments.

1. Turn **Test mode** off in the dashboard.
2. **Developers → API keys** → copy the **live** secret key (`sk_live_…`).
3. **Developers → Webhooks → Add endpoint** — a *new* endpoint, in live mode,
   pointing at the same URL, with the same six events. Live mode does not
   inherit test-mode endpoints.
4. Copy the **new** signing secret. It is different from the test one.
5. Update the variables on both functions:

```bash
appwrite functions update-variable --function-id create-order \
  --variable-id <id> --key STRIPE_SECRET_KEY --value 'sk_live_…' --secret
appwrite functions update-variable --function-id stripe-webhook \
  --variable-id <id> --key STRIPE_SECRET_KEY --value 'sk_live_…' --secret
appwrite functions update-variable --function-id stripe-webhook \
  --variable-id <id> --key STRIPE_WEBHOOK_SECRET --value 'whsec_live_…' --secret
```

(`appwrite functions list-variables --function-id <fn>` gives the ids.)

6. Set `SITE_URL` to the production domain. It is `http://localhost:5173` today,
   which on a deployed site would send every paying customer to their own
   machine instead of the confirmation page.
7. **Redeploy both functions** (§3) — none of the above reaches a running
   function until you do.
8. Place one real order with a real card, for a small amount, and refund it. Test
   mode does not exercise your bank, your account's payout settings, or 3-D
   Secure as your issuer implements it.

**Do not mix modes.** A live secret key with a test signing secret rejects every
delivery; a test key with a live endpoint charges nothing and confirms nothing.
The two secrets on the webhook function must come from the same mode.

---

## 9. What Stripe is deliberately not asked for

- **No shipping address.** `shipping_address_collection` is absent from the
  session. This is a pickup-only bakery; the field would have nowhere to send
  anything.
- **No `payment_method_types`.** Left unset so Stripe offers whatever the
  account has enabled — cards today, wallets like Apple Pay and Google Pay as
  soon as they are turned on in the dashboard, with no code change here.
- **No customer creation.** Orders are matched to accounts by our own `userId`,
  written when the order is created. A Stripe Customer record would be a second
  identity to keep in step for no benefit yet. `customer_profiles` has a
  `stripeCustomerId` column ready if saved cards are ever wanted.

## 10. Where the money figure comes from

Never the browser. The amount on the Stripe page is built from
`orders.totalCents`, which `create-order` computed from the catalogue. Before a
session is created, the line items are added up and compared with that total; a
mismatch throws rather than charging anybody, because two disagreeing numbers
mean one is wrong and there is no way to tell which from inside the function.

A retry (`POST /checkout/pay`) prices from the **order's own** `order_items`
snapshots rather than re-reading the catalogue. The customer has already agreed
a price; quietly re-pricing it on the way to the card form would be indefensible
whichever direction it moved.
