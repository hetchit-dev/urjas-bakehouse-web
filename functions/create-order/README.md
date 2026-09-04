# `create-order`

The only thing in this system that can create an order.

`orders` and `order_items` grant **create permission to no role at all** — not
`Any`, not `Users`, not the `admins` team. A browser session, however
authenticated, has nowhere to write one. This function authenticates with a
server API key, which bypasses table permissions, and it decides every number on
the order from the database. That is what makes price tampering structurally
impossible rather than merely checked for.

## Endpoints

| Method | Path               | What it does                                              |
| ------ | ------------------ | --------------------------------------------------------- |
| `POST` | `/checkout/quote`  | Prices a basket. Reads the catalogue, writes nothing.       |
| `POST` | `/checkout/order`  | Prices a basket and creates a pending order.                |
| `GET`  | `/health`          | Whether the function is configured. Never returns a secret. |

Both `POST` routes run the **same** `priceBasket`, so the total a customer is
shown and the total an order is created for cannot drift apart.

### Request

```jsonc
{
  "idempotencyKey": "3f2a…",              // /checkout/order only
  "customer": {                            // /checkout/order only
    "firstName": "Aanya",
    "lastName": "S",                       // optional — mononyms are real
    "email": "aanya@example.com",
    "phone": "(416) 555-0134",
    "marketingOptIn": false
  },
  "lines": [
    { "lineId": "p:abc|v:-|f:-|m:-", "productId": "abc", "quantity": 2 },
    {
      "lineId": "p:def|v:v1|f:f1|m:Happy Birthday",
      "productId": "def",
      "quantity": 1,
      "variantId": "v1",                   // which weight, for a cake
      "flavourId": "f1",
      "message": "Happy Birthday"
    }
  ],
  "pickup": { "date": "2026-09-12T15:00:00.000Z", "slotId": "…" },
  "note": "Leave at the counter",
  "paymentMethod": "pay_at_pickup"
}
```

**There is no price field, and adding one would have no effect.** A stale client
that still sends `unitPriceCents` checks out correctly; the value is read by
nothing.

`lineId` is the browser's own handle for the line, echoed back untouched so a
response can be matched to a row on screen. It is never stored.

### Response

Every route answers one of two shapes:

```jsonc
{ "ok": true,  "requestId": "k3f9a1", "data":  { … } }
{ "ok": false, "requestId": "k3f9a1", "error": { "code": "cart_changed", "message": "…", "lines": [ … ] } }
```

Failure codes: `bad_request` (400, with `fields` keyed by request path),
`unauthorized` (401), `not_found` (404), `cart_changed` (409, with `lines`),
`conflict` (409), `misconfigured` (500), `server_error` (500).

## Who is asking

A signed-in customer's browser mints a JWT (`account.createJWT()`, valid fifteen
minutes) and sends it as **`x-ub-session-jwt`**. The function verifies it by
asking Appwrite who it belongs to, and believes only the answer.

`x-appwrite-user-id` is deliberately **not** read: the guarantee behind it
depends on how the execution was triggered, and being wrong means filing one
customer's order — with their name and phone number — under another account.

No token is a guest order, which is a normal way to buy a cake here. An
*invalid* token is a 401 rather than a downgrade to guest, so a signed-in
customer never silently loses an order out of their account; the browser mints a
fresh token and retries once.

## Order numbers

`UB-2026-00125`, from an atomic counter row per year (`counters/order_number_2026`),
created on first use. Three layers keep them unique — the atomic increment, the
unique index on `orders.orderNumber`, and a bounded retry. The sequence has
**gaps**: a number is claimed before the order is written and is not returned if
that write fails. A gap is a curiosity; a duplicate would be a wrong receipt.

The number is not a secret. Nothing is reachable by order number alone.

## What it guarantees

- **Prices come from the catalogue**, every time, for every line.
- **Stock cannot oversell.** `decrementRowColumn` with `min: 0` is an atomic
  floor in the database. Two customers racing for the last cake do not both pass
  a check; the second is refused and its transaction never commits.
- **All of the order or none of it.** The `orders` row, every `order_items` row,
  every stock decrement and the slot booking are staged in one Appwrite
  transaction and committed together.
- **A retry is not a second order.** `idempotencyKey` is checked before any work
  and again on a commit conflict. Presenting somebody else's key does not return
  their order — the requester must match on account, or on email for a guest.
- **A changed basket does not become a smaller order.** If anything cannot be
  fulfilled, the whole order is refused with a per-line explanation.

## Deploying

Requires the Appwrite CLI (`npm i -g appwrite-cli`) and an API key with
`functions.read` / `functions.write`.

```bash
appwrite login
appwrite init function          # runtime: Node.js 20, entrypoint: src/main.js
appwrite push function
```

Or in the console: **Functions → Create function → Node.js 20**, entrypoint
`src/main.js`, build command `npm install`, then upload this directory.

**Execute access:** role **Any**. Guest checkout has to work, and the function
is the security boundary — not the ability to call it.

**Environment variables** (Functions → `create-order` → Settings → Environment
variables). Appwrite injects the first two itself:

| Variable                        | Value                                          |
| ------------------------------- | ---------------------------------------------- |
| `APPWRITE_FUNCTION_API_ENDPOINT` | injected                                       |
| `APPWRITE_FUNCTION_PROJECT_ID`   | injected                                       |
| `APPWRITE_API_KEY`               | **required** — `tables.read`, `rows.read`, `rows.write` |
| `APPWRITE_DATABASE_ID`           | `bakehouse`                                    |
| `ORDER_CURRENCY`                 | `CAD` (default)                                |
| `ORDER_TIMEZONE`                 | `America/Toronto` (default)                    |

Table ids are optional and default to the ids in `docs/APPWRITE_SETUP.md` §5.
Override them only for a differently-provisioned project:
`PRODUCTS_TABLE_ID`, `PRODUCT_VARIANTS_TABLE_ID`, `PRODUCT_FLAVOURS_TABLE_ID`,
`CAKE_FLAVOURS_TABLE_ID`, `PRODUCT_IMAGES_TABLE_ID`, `ORDERS_TABLE_ID`,
`ORDER_ITEMS_TABLE_ID`, `PICKUP_SLOTS_TABLE_ID`, `SITE_SETTINGS_TABLE_ID`,
`COUNTERS_TABLE_ID`.

Then put the function's id in the frontend's `.env.local` as
`VITE_APPWRITE_FUNCTION_CREATE_ORDER` and restart the dev server.

Confirm it is live:

```bash
curl -s "https://<function-domain>/health"
# {"ok":true,"requestId":"…","data":{"configured":true,"missing":[],…}}
```

`configured: false` lists exactly which variables are missing, by name.

## Layout

| File             | What it is                                                  |
| ---------------- | ----------------------------------------------------------- |
| `src/main.js`    | Routing, and the two request flows end to end                |
| `src/config.js`  | Environment and limits                                       |
| `src/http.js`    | The response envelope and the failures that fit in it        |
| `src/input.js`   | Request validation — the gate the client's numbers die at    |
| `src/identity.js`| JWT verification                                             |
| `src/catalog.js` | Batched catalogue and settings reads                         |
| `src/pricing.js` | The pure engine: what the basket costs and what cannot be sold |
| `src/pickup.js`  | Lead time and slot capacity                                  |
| `src/orderNumber.js` | `UB-YYYY-NNNNN` from the atomic counter                  |
| `src/orders.js`  | The transactional write, permissions, idempotency            |

`pricing.js` is pure — no network, no clock, no writes — which is what lets the
quote and the order share it without a chance of disagreeing.
