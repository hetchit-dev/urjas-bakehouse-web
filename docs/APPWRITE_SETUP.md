# Appwrite Setup — Urja's Bakehouse

Step-by-step provisioning guide. Follow it top to bottom; each section tells you exactly
where in the console to click and which value to copy into which environment variable.

**Before you start:** nothing here requires application code. When you finish, every ID in
`.env.example` will have a real value and the app can be built against a working backend.

> **Console naming note.** Appwrite renamed some concepts in recent versions. If your console
> shows **Tables / Columns / Rows** instead of **Collections / Attributes / Documents**, they
> are the same things:
> `Database → Collection → Attribute → Document` ≡ `TablesDB → Table → Column → Row`.
> This guide uses the Collections/Attributes wording and notes the alternative where it matters.

**Golden rule:** the only Appwrite values allowed in the frontend are the **endpoint**, the
**project ID**, and non-secret **resource IDs**. An **API key never goes into a `VITE_*`
variable** — it lives only in Appwrite Function environment variables.

---

## 1. Create the Appwrite project

> The free plan's limits shape several decisions in this guide — one database, one
> storage bucket. See **§14** before deviating from it.

1. Go to <https://cloud.appwrite.io> and sign in (or create an account).
   _Self-hosting instead? Everything below is identical except the endpoint in §3._
2. Pick or create an **Organization** (e.g. `Hetchit`).
3. Click **Create project**.
4. **Name:** `urjas-bakehouse-prod`
5. **Project ID:** click the edit (pencil) icon next to the auto-generated ID and set it to
   `urjas-bakehouse-prod`. A readable ID makes every later step easier.
6. **Region:** choose the region closest to Toronto (e.g. `Frankfurt`/`New York` — pick the
   nearest available; latency matters for the admin screens).
7. Click **Create**.

**Recommended:** repeat steps 3–7 to create a second project named `urjas-bakehouse-dev`.
Use it for local development and preview deploys so test orders never touch live data. Every
section of this guide must then be performed twice, once per project.

---

## 2. Add the Web platform (required — without this, CORS blocks everything)

1. In the project, open **Overview** (or **Settings → Platforms**).
2. Click **Add platform → Web App**.
3. **Name:** `Local development`
4. **Hostname:** `localhost`
   Enter the hostname only — no protocol, no port, no trailing slash.
5. Click **Next / Skip optional steps → Done**.

Repeat **Add platform → Web App** for every hostname the site will run on:

| Name              | Hostname                                                |
| ----------------- | ------------------------------------------------------- |
| Local development | `localhost`                                             |
| Preview deploys   | `*.pages.dev` (Cloudflare) or `*.netlify.app` (Netlify) |
| Production        | `urjasbakehouse.com`                                    |
| Production (www)  | `www.urjasbakehouse.com`                                |

> If the app ever fails with a CORS error in the browser console, the cause is almost always a
> missing hostname here.

---

## 3. Find the Project ID and API Endpoint

**Project ID**

- Console → **Settings** (project settings, gear icon) → **Project ID** field. Copy it.
- It is also visible in the browser URL: `https://cloud.appwrite.io/console/project-<PROJECT_ID>/…`
- → `VITE_APPWRITE_PROJECT_ID`

**API Endpoint**

- Console → **Settings** → **API Endpoint**, or **Overview → Integrations / Web SDK snippet**.
- Appwrite Cloud value: `https://cloud.appwrite.io/v1`
  (some regions show `https://<region>.cloud.appwrite.io/v1` — copy exactly what the console shows)
- Self-hosted value: `https://<your-domain>/v1`
- → `VITE_APPWRITE_ENDPOINT`

---

## 4. Create the database

1. Left sidebar → **Databases** (labelled **TablesDB** in newer versions).
2. Click **Create database**.
3. **Name:** `Urja's Bakehouse`
4. **Database ID:** click the pencil icon and set it to `bakehouse` (do not accept the random ID).
5. Click **Create**.

- Copy the Database ID → `VITE_APPWRITE_DATABASE_ID`
- Find it later at: **Databases → Urja's Bakehouse → Settings → Database ID**

---

## 5. Collections

Create each collection below inside the `bakehouse` database:
**Databases → bakehouse → Create collection**, set the **Name**, then click the pencil icon on
the **Collection ID** and type the ID given here (do not use the random ID — the IDs below are
what `.env.example` expects).

For each collection, then:

- add every attribute in its table (**Attributes** tab → **Create attribute**),
- add every index (**Indexes** tab → **Create index**),
- set permissions (**Settings** tab → **Permissions**) per §6.

> ### Provisioning automatically (recommended)
>
> **All 17 tables** — 170 columns and 43 indexes — can be created by script instead of by hand:
>
> ```bash
> npm run appwrite:setup:dry              # print the schema, connect to nothing
> npm run appwrite:setup                  # create everything
> npm run appwrite:setup -- --only=orders # just one or two tables
> ```
>
> The schema lives as data in `scripts/appwriteSchema.mjs`, so it can be read, reviewed and
> diffed; `scripts/setupAppwrite.mjs` applies it. The script is **idempotent** — anything that
> already exists is skipped, so it is safe to re-run after adding a column. It also reports
> **column type drift**: a column created before the schema changed keeps its old type, which
> the script cannot fix without discarding data, so it warns rather than acting.
>
> **Prose columns are TEXT, not VARCHAR.** Appwrite stores a VARCHAR inline in the row and
> MySQL caps a row at 65,535 bytes; at 4 bytes per character a `varchar(5000)` consumes 20,000
> of that on its own. A table with several long prose columns hits "maximum number or size of
> columns reached" and the column fails to create. Every prose field in the schema is therefore
> `text`, which stores its contents outside the row.
>
> It needs `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID` and `APPWRITE_API_KEY` (§10). Those are
> deliberately **not** prefixed `VITE_`: Vite only exposes `VITE_*`, so an API key placed here
> cannot leak into the browser bundle.
>
> Row security and the per-table permission presets (§6) are applied automatically.

**Attribute-type cheat sheet**

| Table says    | Console choice                          | Notes                                                                   |
| ------------- | --------------------------------------- | ----------------------------------------------------------------------- |
| `String(n)`   | String, Size = `n`                      | Size is max characters; you cannot shrink it later.                     |
| `Integer`     | Integer                                 | Optional Min/Max. **All money is stored in cents** (`4200` = `$42.00`). |
| `Boolean`     | Boolean                                 |                                                                         |
| `Datetime`    | Datetime                                | ISO 8601, stored UTC.                                                   |
| `Email`       | Email                                   | Format-validated string.                                                |
| `Url`         | URL                                     | Format-validated string.                                                |
| `Enum[a,b]`   | Enum, one element per line              |                                                                         |
| `String(n)[]` | String, Size = `n`, toggle **Array** on | Arrays cannot be `required` and cannot have a default.                  |

> Appwrite rule: an attribute cannot be both **required** and have a **default**. Where the
> table shows both, choose **required = off** and set the default.

---

### 5.1 `categories` — Table ID: `categories`

| Attribute     | Type             | Required | Default | Array |
| ------------- | ---------------- | -------- | ------- | ----- |
| `name`        | String(128)      | Yes      | —       | No    |
| `slug`        | String(128)      | Yes      | —       | No    |
| `description` | String(500)      | No       | —       | No    |
| `imageFileId` | String(64)       | No       | —       | No    |
| `imageAlt`    | String(300)      | No       | —       | No    |
| `sortOrder`   | Integer (0–9999) | No       | `0`     | No    |
| `isActive`    | Boolean          | No       | `true`  | No    |

**Indexes**

| Key               | Type   | Attributes              | Order    |
| ----------------- | ------ | ----------------------- | -------- |
| `idx_slug`        | Unique | `slug`                  | ASC      |
| `idx_active_sort` | Key    | `isActive`, `sortOrder` | ASC, ASC |

`imageAlt` describes the category photograph. When empty the application falls back to
`"<name> from Urja's Bakehouse"`, so a missing value degrades rather than producing an
undescribed image.

Seed rows: Cheesecakes, Brownies, Gift Hampers, Cupcakes, Cakes.
→ `VITE_APPWRITE_COLLECTION_CATEGORIES`

---

### 5.2 `products` — Table ID: `products`

| Attribute             | Type                    | Required | Default    | Array   |
| --------------------- | ----------------------- | -------- | ---------- | ------- |
| `name`                | String(200)             | Yes      | —          | No      |
| `slug`                | String(200)             | Yes      | —          | No      |
| `shortDescription`    | String(300)             | No       | —          | No      |
| `description`         | String(5000)            | No       | —          | No      |
| `categoryId`          | String(64)              | Yes      | —          | No      |
| `categoryName`        | String(128)             | No       | —          | No      |
| `categorySlug`        | String(128)             | No       | —          | No      |
| `type`                | Enum[`standard`,`cake`] | No       | `standard` | No      |
| `basePriceCents`      | Integer (0–10000000)    | Yes      | —          | No      |
| `compareAtPriceCents` | Integer (0–10000000)    | No       | —          | No      |
| `currency`            | String(3)               | No       | `CAD`      | No      |
| `sku`                 | String(64)              | No       | —          | No      |
| `stock`               | Integer (0–100000)      | No       | `0`        | No      |
| `lowStockThreshold`   | Integer (0–100000)      | No       | `5`        | No      |
| `trackInventory`      | Boolean                 | No       | `true`     | No      |
| `badges`              | String(32)[]            | No       | —          | **Yes** |
| `dietaryTags`         | String(32)[]            | No       | —          | **Yes** |
| `ingredients`         | String(2000)            | No       | —          | No      |
| `allergens`           | String(1000)            | No       | —          | No      |
| `servingInfo`         | String(1000)            | No       | —          | No      |
| `storageInfo`         | String(1000)            | No       | —          | No      |
| `pickupInfo`          | String(1000)            | No       | —          | No      |
| `isActive`            | Boolean                 | No       | `true`     | No      |
| `allowsMessage`       | Boolean                 | No       | `false`    | No      |
| `messageMaxLength`    | Integer (0–200)         | No       | `40`       | No      |
| `isFeatured`          | Boolean                 | No       | `false`    | No      |
| `isBestSeller`        | Boolean                 | No       | `false`    | No      |
| `sortOrder`           | Integer (0–9999)        | No       | `0`        | No      |
| `seoTitle`            | String(200)             | No       | —          | No      |
| `seoDescription`      | String(300)             | No       | —          | No      |

Allowed `badges`: `best_seller`, `eggless`, `handmade`, `no_preservatives`, `pickup_only`.
Allowed `dietaryTags`: `eggless`, `nut_free`, `gluten_free`, `vegetarian`, `contains_nuts`,
`contains_dairy`.

**The two product types**

- **`standard`** — one fixed price (`basePriceCents`) and one stock count (`stock`).
  Cheesecakes, brownies, cupcakes, gift hampers.
- **`cake`** — the customer chooses a **weight** and a **flavour**. Price comes from the
  chosen `product_variants` row; the flavour may add a surcharge from `product_flavours`.
  For a cake, `basePriceCents` is only a fallback: the displayed "From $48.00" is the lowest
  active variant price, and `stock` is ignored in favour of per-variant stock.

**Denormalised category fields.** `categoryName` and `categorySlug` are copies. They exist so
a grid of thirty product cards is one query rather than thirty-one. The admin form writes all
three together; renaming a category is a batch update, which is the accepted cost.

**Indexes**

| Key                   | Type     | Attributes               | Order    |
| --------------------- | -------- | ------------------------ | -------- |
| `idx_slug`            | Unique   | `slug`                   | ASC      |
| `idx_category_active` | Key      | `categoryId`, `isActive` | ASC, ASC |
| `idx_active_sort`     | Key      | `isActive`, `sortOrder`  | ASC, ASC |
| `idx_price`           | Key      | `basePriceCents`         | ASC      |
| `idx_type`            | Key      | `type`                   | ASC      |
| `idx_bestseller`      | Key      | `isBestSeller`           | ASC      |
| `idx_featured`        | Key      | `isFeatured`             | ASC      |
| `idx_search`          | Fulltext | `name`                   | ASC      |

→ `VITE_APPWRITE_COLLECTION_PRODUCTS`

---

### 5.3 `product_images` — Table ID: `product_images`

One row per photograph. A separate table rather than an array of file IDs on the product,
because **every image needs its own alt text** and its own position — and alt text is not
optional on this site.

| Attribute   | Type            | Required | Default | Array |
| ----------- | --------------- | -------- | ------- | ----- |
| `productId` | String(64)      | Yes      | —       | No    |
| `fileId`    | String(64)      | Yes      | —       | No    |
| `alt`       | String(300)     | **Yes**  | —       | No    |
| `sortOrder` | Integer (0–999) | No       | `0`     | No    |
| `isPrimary` | Boolean         | No       | `false` | No    |

**Indexes**

| Key                   | Type | Attributes               | Order    |
| --------------------- | ---- | ------------------------ | -------- |
| `idx_product`         | Key  | `productId`              | ASC      |
| `idx_product_sort`    | Key  | `productId`, `sortOrder` | ASC, ASC |
| `idx_product_primary` | Key  | `productId`, `isPrimary` | ASC, ASC |

`alt` is **required at the database**, not merely validated in the form. An image without a
description is unusable to anyone browsing with a screen reader, and the product name is a
poor substitute for one. The card falls back to the primary image, then the lowest
`sortOrder`; with no images at all it renders the branded placeholder.

→ `VITE_APPWRITE_COLLECTION_PRODUCT_IMAGES`

---

### 5.4 `cake_flavours` — Table ID: `cake_flavours`

The shared flavour library: Chocolate Truffle, Vanilla, Red Velvet, Butterscotch, Pistachio…

Global rather than per-cake, so the same flavour can be offered on several cakes without being
retyped, and correcting a spelling fixes it everywhere at once.

| Attribute     | Type            | Required | Default | Array |
| ------------- | --------------- | -------- | ------- | ----- |
| `name`        | String(64)      | Yes      | —       | No    |
| `slug`        | String(64)      | Yes      | —       | No    |
| `description` | String(300)     | No       | —       | No    |
| `isActive`    | Boolean         | No       | `true`  | No    |
| `sortOrder`   | Integer (0–999) | No       | `0`     | No    |

**Indexes**

| Key               | Type   | Attributes              | Order    |
| ----------------- | ------ | ----------------------- | -------- |
| `idx_slug`        | Unique | `slug`                  | ASC      |
| `idx_active_sort` | Key    | `isActive`, `sortOrder` | ASC, ASC |

→ `VITE_APPWRITE_COLLECTION_CAKE_FLAVOURS`

---

### 5.5 `product_flavours` — Table ID: `product_flavours`

The join that says **"this cake offers this flavour"**, and what it costs.

This is how each cake chooses its own subset of the flavour library: a flavour is offered
only when a row exists linking it to that product.

| Attribute         | Type                         | Required | Default | Array |
| ----------------- | ---------------------------- | -------- | ------- | ----- |
| `productId`       | String(64)                   | Yes      | —       | No    |
| `flavourId`       | String(64)                   | Yes      | —       | No    |
| `priceDeltaCents` | Integer (−10000000–10000000) | No       | `0`     | No    |
| `isDefault`       | Boolean                      | No       | `false` | No    |
| `isActive`        | Boolean                      | No       | `true`  | No    |
| `sortOrder`       | Integer (0–999)              | No       | `0`     | No    |

**Indexes**

| Key                   | Type | Attributes               | Order    |
| --------------------- | ---- | ------------------------ | -------- |
| `idx_product`         | Key  | `productId`              | ASC      |
| `idx_flavour`         | Key  | `flavourId`              | ASC      |
| `idx_product_flavour` | Key  | `productId`, `flavourId` | ASC, ASC |
| `idx_product_sort`    | Key  | `productId`, `sortOrder` | ASC, ASC |

**`priceDeltaCents` lives on the join, not on the flavour.** A surcharge belongs to the
pairing: pistachio may add nothing to a small cake and several dollars to a large one. The
range allows negative values so a flavour can be promoted at a discount.

`idx_product_flavour` is a **Key** index, not Unique — Appwrite unique indexes collide across
empty values, so the one-row-per-pairing rule is enforced by the admin form instead.

→ `VITE_APPWRITE_COLLECTION_PRODUCT_FLAVOURS`

---

### 5.6 `product_variants` — Table ID: `product_variants`

One row per **weight** a cake is offered in, each with its **own independent price**.

| Attribute     | Type                                                         | Required | Default | Array |
| ------------- | ------------------------------------------------------------ | -------- | ------- | ----- |
| `productId`   | String(64)                                                   | Yes      | —       | No    |
| `weightGrams` | Enum[`500`,`1000`,`1500`,`2000`,`2500`,`3000`,`3500`,`4000`] | Yes      | —       | No    |
| `priceCents`  | Integer (0–10000000)                                         | Yes      | —       | No    |
| `sku`         | String(64)                                                   | No       | —       | No    |
| `stock`       | Integer (0–100000)                                           | No       | `0`     | No    |
| `isActive`    | Boolean                                                      | No       | `true`  | No    |
| `sortOrder`   | Integer (0–999)                                              | No       | `0`     | No    |

**Indexes**

| Key                  | Type | Attributes                 | Order    |
| -------------------- | ---- | -------------------------- | -------- |
| `idx_product`        | Key  | `productId`                | ASC      |
| `idx_product_weight` | Key  | `productId`, `weightGrams` | ASC, ASC |
| `idx_product_active` | Key  | `productId`, `isActive`    | ASC, ASC |
| `idx_sku`            | Key  | `sku`                      | ASC      |

Three decisions worth understanding:

1. **`weightGrams` is an Enum, not an Integer.** The bakehouse produces eight tin sizes, so a
   1,750 g cake is a data-entry mistake rather than a product. An enum rejects it at the
   database. Appwrite stores enum values as strings, so a row holds `"1000"`; the application
   converts it to the number `1000` at the boundary (`cakeWeightSchema`).
2. **Each cake chooses its own weights** by having a variant row only for the sizes it offers.
   There is no "supported weights" list on the product — the rows _are_ the list.
3. **Every weight is priced independently.** A 2 kg cake is not twice a 1 kg cake: ingredients
   do not scale linearly and decoration barely scales at all. The application never multiplies
   one tier to get another; it reads `priceCents` from the chosen row.

A cake's line total is `variant.priceCents + flavour.priceDeltaCents`, times quantity —
computed in exactly one place (`calculateCakeLinePriceCents`), which the product page, the
cart, the checkout summary and the server-side `create-order` function all call.

→ `VITE_APPWRITE_COLLECTION_PRODUCT_VARIANTS`

---

### 5.7 `orders` — Collection ID: `orders`

| Attribute               | Type                                                                                       | Required | Default           | Array |
| ----------------------- | ------------------------------------------------------------------------------------------ | -------- | ----------------- | ----- |
| `orderNumber`           | String(32)                                                                                 | Yes      | —                 | No    |
| `userId`                | String(64)                                                                                 | No       | —                 | No    |
| `email`                 | Email                                                                                      | Yes      | —                 | No    |
| `firstName`             | String(100)                                                                                | Yes      | —                 | No    |
| `lastName`              | String(100)                                                                                | Yes      | —                 | No    |
| `phone`                 | String(32)                                                                                 | Yes      | —                 | No    |
| `status`                | Enum[`pending_payment`,`confirmed`,`preparing`,`ready`,`completed`,`cancelled`,`refunded`] | No       | `pending_payment` | No    |
| `paymentStatus`         | Enum[`unpaid`,`processing`,`paid`,`failed`,`refunded`]                                     | No       | `unpaid`          | No    |
| `paymentMethod`         | Enum[`stripe`,`pay_at_pickup`]                                                             | No       | —                 | No    |
| `subtotalCents`         | Integer (min 0)                                                                            | Yes      | —                 | No    |
| `pickupFeeCents`        | Integer (min 0)                                                                            | No       | `0`               | No    |
| `taxCents`              | Integer (min 0)                                                                            | No       | `0`               | No    |
| `discountCents`         | Integer (min 0)                                                                            | No       | `0`               | No    |
| `totalCents`            | Integer (min 0)                                                                            | Yes      | —                 | No    |
| `currency`              | String(3)                                                                                  | No       | `CAD`             | No    |
| `itemCount`             | Integer (min 0)                                                                            | No       | `0`               | No    |
| `pickupDate`            | Datetime                                                                                   | Yes      | —                 | No    |
| `pickupSlotId`          | String(64)                                                                                 | No       | —                 | No    |
| `pickupWindow`          | String(64)                                                                                 | No       | —                 | No    |
| `pickupLocation`        | String(300)                                                                                | No       | —                 | No    |
| `customerNote`          | String(1000)                                                                               | No       | —                 | No    |
| `adminNote`             | String(1000)                                                                               | No       | —                 | No    |
| `marketingOptIn`        | Boolean                                                                                    | No       | `false`           | No    |
| `idempotencyKey`        | String(64)                                                                                 | Yes      | —                 | No    |
| `accessToken`           | String(64)                                                                                 | No       | —                 | No    |
| `stripeCheckoutSessionId` | String(255)                                                                              | No       | —                 | No    |
| `stripePaymentIntentId` | String(64)                                                                                 | No       | —                 | No    |
| `stripeChargeId`        | String(64)                                                                                 | No       | —                 | No    |
| `confirmedAt`           | Datetime                                                                                   | No       | —                 | No    |
| `readyAt`               | Datetime                                                                                   | No       | —                 | No    |
| `completedAt`           | Datetime                                                                                   | No       | —                 | No    |
| `cancelledAt`           | Datetime                                                                                   | No       | —                 | No    |
| `stockReleasedAt`       | Datetime                                                                                   | No       | —                 | No    |

`accessToken` is an unguessable handle for one order, generated at creation and
carried in the confirmation URL. It is what lets a **guest** see the order they
just placed — a guest order has no account to grant a row permission to, so
without it there is no session anywhere that could read it. It is a **read**
capability for exactly one order: it cannot change anything, cannot list orders,
and names no other record.

`stockReleasedAt` records when a reservation was given back. Its presence is one
of the three guards that stop a replayed webhook from inflating stock — see
`functions/stripe-webhook/README.md`.

**Indexes**

| Key                  | Type   | Attributes              | Order    |
| -------------------- | ------ | ----------------------- | -------- |
| `idx_order_number`   | Unique | `orderNumber`           | ASC      |
| `idx_idempotency`    | Unique | `idempotencyKey`        | ASC      |
| `idx_user`           | Key    | `userId`                | ASC      |
| `idx_status_pickup`  | Key    | `status`, `pickupDate`  | ASC, ASC |
| `idx_pickup_date`    | Key    | `pickupDate`            | DESC     |
| `idx_email`          | Key    | `email`                 | ASC      |
| `idx_payment_intent` | Key    | `stripePaymentIntentId` | ASC      |

`orderNumber` format: `UB-YYYY-NNNNN` (e.g. `UB-2026-00125`), generated server-side from the
`counters` collection.

→ `VITE_APPWRITE_COLLECTION_ORDERS`

---

### 5.8 `order_items` — Collection ID: `order_items`

Values are **snapshots** taken at purchase time. They must never be recalculated from the live
product later — a price change must not rewrite history.

| Attribute        | Type                            | Required | Default    | Array |
| ---------------- | ------------------------------- | -------- | ---------- | ----- |
| `orderId`        | String(64)                      | Yes      | —          | No    |
| `orderNumber`    | String(32)                      | Yes      | —          | No    |
| `productId`      | String(64)                      | Yes      | —          | No    |
| `productName`    | String(200)                     | Yes      | —          | No    |
| `productSlug`    | String(200)                     | No       | —          | No    |
| `sku`            | String(64)                      | No       | —          | No    |
| `imageFileId`    | String(64)                      | No       | —          | No    |
| `type`           | Enum[`standard`,`cake`]         | No       | `standard` | No    |
| `variantId`      | String(64)                      | No       | —          | No    |
| `variantLabel`   | String(64)                      | No       | —          | No    |
| `flavourId`      | String(64)                      | No       | —          | No    |
| `flavourLabel`   | String(64)                      | No       | —          | No    |
| `message`        | String(200)                     | No       | —          | No    |
| `unitPriceCents` | Integer (min 0)                 | Yes      | —          | No    |
| `quantity`       | Integer (min 1)                 | Yes      | —          | No    |
| `lineTotalCents` | Integer (min 0)                 | Yes      | —          | No    |
| `lineNumber`     | Integer (min 0)                 | No       | `0`        | No    |
| `stockTaken`     | Boolean                         | No       | `false`    | No    |

`sku` is the SKU **as it read at purchase**. A cake takes its variant's SKU, so
the kitchen slip says which weight was sold, not which product.

`stockTaken` records whether this line actually decremented a shelf when the
order was created. Recorded rather than recomputed: an untracked product takes
no stock, and `trackInventory` can be switched on afterwards — so asking the
catalogue at release time could hand back stock that was never taken.

`lineNumber` fixes the order of the lines on the receipt. Without it a read with
no order clause returns rows in whatever order the database finds convenient,
which is not promised to be stable — a receipt that reshuffles between two loads
reads as a different order.

**Indexes**

| Key                | Type | Attributes              | Order    |
| ------------------ | ---- | ----------------------- | -------- |
| `idx_order`        | Key  | `orderId`               | ASC      |
| `idx_order_line`   | Key  | `orderId`, `lineNumber` | ASC, ASC |
| `idx_order_number` | Key  | `orderNumber`           | ASC      |
| `idx_product`      | Key  | `productId`             | ASC      |

→ `VITE_APPWRITE_COLLECTION_ORDER_ITEMS`

---

### 5.9 `customer_profiles` — Collection ID: `customer_profiles`

| Attribute          | Type         | Required | Default | Array |
| ------------------ | ------------ | -------- | ------- | ----- |
| `userId`           | String(64)   | Yes      | —       | No    |
| `firstName`        | String(100)  | Yes      | —       | No    |
| `lastName`         | String(100)  | Yes      | —       | No    |
| `email`            | Email        | Yes      | —       | No    |
| `phone`            | String(32)   | No       | —       | No    |
| `marketingOptIn`   | Boolean      | No       | `false` | No    |
| `stripeCustomerId` | String(64)   | No       | —       | No    |
| `adminNote`        | String(1000) | No       | —       | No    |

**Indexes**

| Key         | Type   | Attributes | Order |
| ----------- | ------ | ---------- | ----- |
| `idx_user`  | Unique | `userId`   | ASC   |
| `idx_email` | Key    | `email`    | ASC   |

→ `VITE_APPWRITE_COLLECTION_CUSTOMER_PROFILES`

---

### 5.10 `addresses` — Collection ID: `addresses`

Not used for shipping (pickup only) — it backs the **Addresses** screen in the account area and
future billing needs.

| Attribute    | Type        | Required | Default | Array |
| ------------ | ----------- | -------- | ------- | ----- |
| `userId`     | String(64)  | Yes      | —       | No    |
| `label`      | String(64)  | No       | —       | No    |
| `line1`      | String(200) | Yes      | —       | No    |
| `line2`      | String(200) | No       | —       | No    |
| `city`       | String(100) | Yes      | —       | No    |
| `province`   | String(100) | Yes      | —       | No    |
| `postalCode` | String(20)  | Yes      | —       | No    |
| `country`    | String(2)   | No       | `CA`    | No    |
| `isDefault`  | Boolean     | No       | `false` | No    |

**Indexes:** `idx_user` — Key — `userId` ASC

→ `VITE_APPWRITE_COLLECTION_ADDRESSES`

---

### 5.11 `pickup_slots` — Collection ID: `pickup_slots`

| Attribute     | Type            | Required | Default | Array |
| ------------- | --------------- | -------- | ------- | ----- |
| `date`        | Datetime        | Yes      | —       | No    |
| `startTime`   | String(8)       | Yes      | —       | No    |
| `endTime`     | String(8)       | Yes      | —       | No    |
| `label`       | String(64)      | Yes      | —       | No    |
| `capacity`    | Integer (min 0) | No       | `10`    | No    |
| `bookedCount` | Integer (min 0) | No       | `0`     | No    |
| `isActive`    | Boolean         | No       | `true`  | No    |

`startTime`/`endTime` are 24-hour `HH:MM` strings; `label` is the display form
(`"2:00 PM – 4:00 PM"`).

**Indexes**

| Key               | Type | Attributes         | Order    |
| ----------------- | ---- | ------------------ | -------- |
| `idx_date_active` | Key  | `date`, `isActive` | ASC, ASC |
| `idx_date`        | Key  | `date`             | ASC      |

→ `VITE_APPWRITE_COLLECTION_PICKUP_SLOTS`

---

### 5.12 `testimonials` — Collection ID: `testimonials`

| Attribute     | Type                   | Required | Default | Array |
| ------------- | ---------------------- | -------- | ------- | ----- |
| `authorName`  | String(100)            | Yes      | —       | No    |
| `quote`       | String(600)            | Yes      | —       | No    |
| `rating`      | Integer (min 1, max 5) | No       | `5`     | No    |
| `location`    | String(100)            | No       | —       | No    |
| `isPublished` | Boolean                | No       | `false` | No    |
| `sortOrder`   | Integer                | No       | `0`     | No    |

**Indexes:** `idx_published_sort` — Key — `isPublished`, `sortOrder` ASC, ASC

→ `VITE_APPWRITE_COLLECTION_TESTIMONIALS`

---

### 5.13 `content_blocks` — Collection ID: `content_blocks`

Keyed CMS blocks for homepage sections and chrome.

| Attribute     | Type          | Required | Default | Array |
| ------------- | ------------- | -------- | ------- | ----- |
| `key`         | String(100)   | Yes      | —       | No    |
| `payload`     | String(20000) | Yes      | —       | No    |
| `isPublished` | Boolean       | No       | `true`  | No    |
| `updatedBy`   | String(64)    | No       | —       | No    |

`payload` holds JSON validated against a per-key schema in the app. Planned keys:
`home.hero`, `home.categories`, `home.best_sellers`, `home.whos_urja`, `home.badges`,
`home.about`, `home.testimonials`, `footer.columns`, `announcement.bar`.

**Indexes:** `idx_key` — Unique — `key` ASC

→ `VITE_APPWRITE_COLLECTION_CONTENT_BLOCKS`

---

### 5.14 `pages` — Collection ID: `pages`

| Attribute        | Type          | Required | Default | Array |
| ---------------- | ------------- | -------- | ------- | ----- |
| `slug`           | String(100)   | Yes      | —       | No    |
| `title`          | String(200)   | Yes      | —       | No    |
| `body`           | String(50000) | Yes      | —       | No    |
| `seoTitle`       | String(200)   | No       | —       | No    |
| `seoDescription` | String(300)   | No       | —       | No    |
| `isPublished`    | Boolean       | No       | `true`  | No    |

Seed slugs: `about`, `faq`, `ingredients`, `returns`, `privacy`, `terms`, `contact`.

**Indexes:** `idx_slug` — Unique — `slug` ASC

→ `VITE_APPWRITE_COLLECTION_PAGES`

---

### 5.15 `site_settings` — Collection ID: `site_settings`

Exactly one document, created manually with **Document ID = `default`**.

| Attribute             | Type                       | Required | Default            | Array |
| --------------------- | -------------------------- | -------- | ------------------ | ----- |
| `businessName`        | String(120)                | No       | `Urja's Bakehouse` | No    |
| `pickupAddress`       | String(300)                | Yes      | —                  | No    |
| `pickupCity`          | String(100)                | No       | `Toronto`          | No    |
| `pickupProvince`      | String(100)                | No       | `ON`               | No    |
| `pickupPostalCode`    | String(20)                 | No       | —                  | No    |
| `openingHours`        | String(2000)               | No       | —                  | No    |
| `contactEmail`        | Email                      | Yes      | —                  | No    |
| `contactPhone`        | String(32)                 | No       | —                  | No    |
| `pickupFeeCents`      | Integer (min 0)            | No       | `0`                | No    |
| `taxRateBps`          | Integer (min 0, max 10000) | No       | `0`                | No    |
| `currency`            | String(3)                  | No       | `CAD`              | No    |
| `orderLeadTimeHours`  | Integer (min 0)            | No       | `48`               | No    |
| `announcementText`    | String(300)                | No       | —                  | No    |
| `announcementEnabled` | Boolean                    | No       | `false`            | No    |
| `instagramUrl`        | URL                        | No       | —                  | No    |
| `facebookUrl`         | URL                        | No       | —                  | No    |
| `tiktokUrl`           | URL                        | No       | —                  | No    |
| `youtubeUrl`          | URL                        | No       | —                  | No    |

`taxRateBps` is basis points (`1300` = 13 % HST). **Leave it at `0` — v1 prices are
tax-inclusive and HST is not itemised.** The attribute exists so tax can be enabled later
without a schema change. `openingHours` is a JSON string.
**Indexes:** none required (single document read by ID).

→ `VITE_APPWRITE_COLLECTION_SITE_SETTINGS`

---

### 5.16 `contact_messages` — Collection ID: `contact_messages`

| Attribute | Type                                    | Required | Default        | Array |
| --------- | --------------------------------------- | -------- | -------------- | ----- |
| `name`    | String(120)                             | Yes      | —              | No    |
| `email`   | Email                                   | Yes      | —              | No    |
| `phone`   | String(32)                              | No       | —              | No    |
| `subject` | String(200)                             | No       | —              | No    |
| `message` | String(3000)                            | Yes      | —              | No    |
| `status`  | Enum[`new`,`read`,`replied`,`archived`] | No       | `new`          | No    |
| `source`  | String(64)                              | No       | `contact_form` | No    |

**Indexes:** `idx_status` — Key — `status` ASC

→ `VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES`

---

### 5.17 `counters` — Collection ID: `counters`

Backs sequential order numbers. **Server-only — no client role may read or write it.**

| Attribute | Type            | Required | Default | Array |
| --------- | --------------- | -------- | ------- | ----- |
| `key`     | String(64)      | Yes      | —       | No    |
| `value`   | Integer (min 0) | No       | `0`     | No    |

**Indexes:** `idx_key` — Unique — `key` ASC

**No seeding required.** The `create-order` Function creates the year's counter
on first use, and does it in a way that two simultaneous first orders cannot
both start at 1: `createRow` with an explicit row id is exclusive, so exactly one
execution creates the row and every other one is refused with a 409 and
increments the row that now exists. (`upsertRow` would be shorter and wrong — it
would happily reset a counter that had reached 40 back to 0 and hand out forty
numbers a second time.)

Row ID = the key, e.g. `order_number_2026` with `key = "order_number_2026"`.

Verified against this project: fifty concurrent increments returned fifty
distinct values and the stored value ended at exactly the fiftieth. That atomicity
is the first of the three layers described in §11.1.

→ `VITE_APPWRITE_COLLECTION_COUNTERS` _(optional in the frontend env — the Function needs it,
the browser does not)_

---

### 5.18 `webhook_events` — Collection ID: `webhook_events`

What makes the Stripe webhook idempotent. **Server-only — no client role may
read or write it.**

| Attribute    | Type                          | Required | Default      | Array |
| ------------ | ----------------------------- | -------- | ------------ | ----- |
| `eventId`    | String(255)                   | Yes      | —            | No    |
| `type`       | String(100)                   | Yes      | —            | No    |
| `orderId`    | String(64)                    | No       | —            | No    |
| `status`     | Enum[`processing`,`done`]     | No       | `processing` | No    |
| `receivedAt` | Datetime                      | No       | —            | No    |
| `note`       | String(500)                   | No       | —            | No    |

**Indexes:** `idx_event` — Unique — `eventId` ASC; `idx_order` — Key — `orderId` ASC

The row **id** is a SHA-256 of the Stripe event id, not the id itself: Appwrite
allows 36 characters and Stripe's format is Stripe's to change. `createRow` with
an explicit id is exclusive, so the second delivery of an event loses the race
and does no work.

Stripe retries any delivery that does not answer 2xx, for up to three days, and
can deliver the same event more than once even when nothing failed — so this is
the normal path, not an edge case.

Permissions: **leave all four empty**, Document Security **off**. Only the server
API key touches it.

---

## 6. Permissions

Set these on each collection: **Collection → Settings → Permissions**.
Where the table says "document-level", also enable **Settings → Document Security** on that
collection, so per-document permissions written at creation time apply.

Roles you will see in the console picker: **Any** (guests included), **Users** (any signed-in
user), **Team** (pick `admins` — created in §8), **User** (a specific user ID), **Label**.

### 6.1 Public catalogue & content

`products`, `product_images`, `cake_flavours`, `product_flavours`, `product_variants`,
`categories`, `testimonials`,
`content_blocks`, `pages`, `site_settings`, `pickup_slots`

| Permission | Role              |
| ---------- | ----------------- |
| Read       | **Any**           |
| Create     | **Team → admins** |
| Update     | **Team → admins** |
| Delete     | **Team → admins** |

Document Security: **off**.

### 6.2 `orders` and `order_items`

| Permission | Role                   |
| ---------- | ---------------------- |
| Read       | **Team → admins**      |
| Create     | _(none — leave empty)_ |
| Update     | **Team → admins**      |
| Delete     | **Team → admins**      |

Document Security: **ON**.

Leaving **Create** empty is deliberate: no browser session can create an order. The
`create-order` Function uses a server API key, which bypasses collection permissions, and
writes per-document read permission for the buyer:
`Permission.read(Role.user(userId))` for signed-in customers. Guest orders carry no user role
and are retrieved by order number + email through a Function.

### 6.3 `customer_profiles` and `addresses`

| Permission | Role              |
| ---------- | ----------------- |
| Read       | **Team → admins** |
| Create     | **Users**         |
| Update     | **Team → admins** |
| Delete     | **Team → admins** |

Document Security: **ON**. Each document is created with
`Permission.read(Role.user(uid))`, `Permission.update(Role.user(uid))`,
`Permission.delete(Role.user(uid))`, so customers manage only their own records.

### 6.4 `contact_messages`

| Permission | Role              |
| ---------- | ----------------- |
| Read       | **Team → admins** |
| Create     | **Any**           |
| Update     | **Team → admins** |
| Delete     | **Team → admins** |

Document Security: **off**. (If the form attracts spam, move creation behind a Function with a
rate limit / captcha.)

### 6.5 `counters` and `webhook_events`

Leave **all four permissions empty** and Document Security **off** on both. Only
the server API key touches them.

`webhook_events` in particular must not be readable by anyone: it is the lock
that stops a replayed Stripe delivery from being processed twice, and a client
that could delete a row from it could make a webhook run again.

---

## 7. Storage — one bucket

### 7.1 Why one

The Appwrite Cloud **free plan allows a single bucket per project**. This site therefore stores
product photography, editorial imagery and brand assets together in one bucket rather than the
three the earlier draft of this guide described.

Nothing meaningful is lost. Appwrite buckets are not folders and impose no hierarchy; every file
is already reached by id from a database row (`product_images.fileId`, `content_blocks.imageFileId`,
and so on), so no lookup depended on which bucket a file lived in. The only things separate
buckets bought were per-role size caps and extension lists — and those are simply merged into the
widest of the three below.

### 7.2 The bucket

**Storage → Create bucket**. Click the pencil on the Bucket ID and set it exactly.

| Bucket ID         | Name            | Max file size | Allowed extensions                     |
| ----------------- | --------------- | ------------- | -------------------------------------- |
| `bakehouse-media` | Bakehouse Media | 10 MB         | `jpg, jpeg, png, webp, avif, svg, ico` |

Settings:

| Setting           | Value    | Why                                                                                                                     |
| ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| **File security** | **Off**  | Bucket permissions apply to every file. Product images are public; there is nothing per-file to protect.                |
| **Encryption**    | On       | At rest. Free.                                                                                                          |
| **Antivirus**     | On       | Admin uploads only, but cheap insurance.                                                                                |
| **Compression**   | **None** | Every allowed extension is an already-compressed image format. Gzip would spend CPU to make the file slightly _larger_. |

Permissions:

| Permission                   | Role              | Why                                                               |
| ---------------------------- | ----------------- | ----------------------------------------------------------------- |
| **Read**                     | **Any**           | A visitor must be able to load a product photo without a session. |
| **Create / Update / Delete** | **Team → admins** | Only the admin panel uploads.                                     |

> A bucket created by hand in the console starts with an **empty permission list**, which means
> nobody — not even the site loading a product photo — can read a file from it. `npm run
appwrite:setup` reconciles the permissions on every run, so it is the reliable way to create it.

Bucket ID is at **Storage → bakehouse-media → Settings → Bucket ID**.

→ `VITE_APPWRITE_BUCKET_MEDIA`

### 7.3 File-id naming convention

Because one bucket holds every kind of file, the **file id carries the role**. An Appwrite file id
is at most 36 characters of `a-z A-Z 0-9 . - _` and may not start with a special character, which
leaves plenty of room:

| Prefix   | Holds                        | Example                   |
| -------- | ---------------------------- | ------------------------- |
| `prod-`  | Product photography          | `prod-kunafa-pistachio-1` |
| `cont-`  | Editorial / homepage imagery | `cont-hero-storefront`    |
| `brand-` | Logo, favicon, wordmark      | `brand-logo-primary`      |

This is a convention for humans reading the console and for bulk operations, not something the app
depends on: the app always resolves a file id from a database row.

### 7.4 Splitting the storage later

The frontend already reads a bucket id **per logical role** — `imageBuckets.product`,
`.content`, `.brand` in `src/lib/appwrite/imageUrl.ts`. All three resolve to
`VITE_APPWRITE_BUCKET_MEDIA` by default.

On a plan that allows several buckets, create them, set
`VITE_APPWRITE_BUCKET_PRODUCT_IMAGES` / `_CONTENT_IMAGES` / `_BRAND_ASSETS`, and the split takes
effect with **no code change**. Existing files would need to be moved by hand, which is the real
reason to decide before uploading a large library.

### 7.5 Who may upload, and who may look

Both the bucket and the `product_images` table carry the same shape of permission, and both were
read back from the live project on 2026-09-03 rather than taken from the provisioning script:

| Resource                    | Read  | Create / Update / Delete |
| --------------------------- | ----- | ------------------------ |
| `bakehouse-media` bucket    | `Any` | `Team → admins`          |
| `product_images` table      | `Any` | `Team → admins`          |
| `products`, `categories`, `cake_flavours`, `product_variants`, `product_flavours` | `Any` | `Team → admins` |

That is the whole authorisation story for images, and it is enforced by Appwrite on every
request:

- **Customers and signed-out visitors can read every product image.** They have to — a shop
  whose photographs 403 is not a shop. `Read = Any` on both the bucket and the table is
  deliberate, not an oversight.
- **Only a confirmed member of the `admins` team can upload, replace or delete.** Verified by
  attempt: a signed-in non-admin is refused `401 user_unauthorized` on these tables, and the
  same applies to the bucket. The admin panel's own checks are conveniences; this is the control.
- **`fileSecurity` is off**, so files carry no per-file permissions and the bucket's rules apply
  to all of them uniformly. Upload code must **not** pass a `permissions` array — it would be
  ignored, and would imply a per-file rule that does not exist.

**File ids carry a role prefix**, because one bucket holds everything: `prod-` for product
photography, `cont-` for category and editorial imagery, `brand-` for the logo and favicon.
Appwrite caps an id at 36 characters, and the panel generates `<role>-<24 hex characters>` — 29
characters, with room to spare.

**The bucket's own limits**, which it enforces regardless of what any form checks first:

| Setting | Value |
| --- | --- |
| Maximum file size | 10 MB |
| Allowed extensions | `jpg`, `jpeg`, `png`, `webp`, `avif`, `svg`, `ico` |
| Encryption | On |
| Antivirus | On |
| Compression | None |

A disallowed extension is refused with `400 storage_file_type_unsupported` — verified by
attempting to upload a `.txt`. The admin forms check type and size before sending, purely so
nobody learns the limit after a nine-megabyte upload.

**The placeholder system is not going away.** `AppImage` falls back to the branded placeholder
whenever a product has no images, or an image fails to load. Most products have no photography
yet and some may never get any; the image manager adds a way to replace that fallback, not a
requirement to. See IMPLEMENTATION_PLAN §13.9.

---

### 7.6 Image transformations are blocked on the free plan

Appwrite serves a stored image two ways:

| Endpoint   | What it does                          | Free plan |
| ---------- | ------------------------------------- | --------- |
| `/view`    | Returns the file exactly as uploaded  | **Works** |
| `/preview` | Resizes, crops and re-encodes         | **403**   |

Every request to `/preview` returns `403 storage_image_transformations_blocked`, with any
parameters or none, and **including requests made with a privileged API key** — it is the
endpoint that is gated, not any particular transformation. Verified against this project on
2026-09-03.

The application therefore builds `/view` URLs by default and emits no `srcSet`, because every
width would resolve to the same file. Two consequences worth knowing:

1. **Upload images close to the size they will be displayed at.** A 4 MB photograph is a 4 MB
   download on a phone; nothing resizes it. The admin image field says so and warns above 300 KB.
2. **Nothing appears broken if this is got wrong.** `AppImage` falls back to the branded
   placeholder whenever an image fails to load, so pointing the site at `/preview` would not
   raise an error anybody would see — the storefront would simply show placeholders forever while
   real photography sat in the bucket. That is why the default is the working endpoint rather
   than the better one.

After upgrading to a plan that allows transformations, set:

```
VITE_APPWRITE_IMAGE_TRANSFORMS=true
```

That restores resizing, the `webp` conversion and the responsive `srcSet`. It is the only change
required — no code, no re-upload.

---

### 7.7 If a differently-named bucket already exists

On the free plan the single slot may already be taken by a bucket from the older three-bucket
plan. `npm run appwrite:setup` detects this and stops rather than failing on the quota. Two ways
out:

**Keep the existing bucket** — add its id to `.env.local`:

```
VITE_APPWRITE_BUCKET_MEDIA=product-images
```

**Replace it** — deletes it and creates `bakehouse-media`. The script refuses unless the bucket is
empty, so this is only free before you have uploaded anything:

```
npm run appwrite:setup -- --replace-bucket
```

---

## 8. Authentication

### 8.1 Auth methods

**Auth → Settings**:

1. **Email/Password** — **Enabled** (the primary method).
2. **Phone (SMS)** — Disabled.
3. **Anonymous** — Disabled (guest checkout works without sessions).
4. **Magic URL / Email OTP** — Disabled for v1.
5. **OAuth2 → Google** — Disabled for v1; enable later by adding the Google client ID/secret
   and the redirect URL Appwrite displays.

### 8.2 Security settings

**Auth → Security**:

- **Session length:** 1 year (customers) — acceptable for a low-risk storefront.
- **Sessions limit:** 10.
- **Password history:** 3. **Password dictionary:** enabled. **Personal data in password:** disallowed.
- **Max sessions / user limit:** leave default.

### 8.3 Email templates

**Auth → Templates** — customise sender name/address and the copy for:
`Account verification`, `Password reset`, `Magic URL` (unused), `Invitation` (team invites).

On Appwrite Cloud the default sender is a shared Appwrite address. For production, configure a
custom **SMTP** provider under **Settings → SMTP** so verification and reset emails come from
`hello@urjasbakehouse.com` and don't land in spam.

### 8.4 Password reset redirect URL

`requestPasswordReset()` calls `account.createRecovery()` with
`new URL('/reset-password', VITE_SITE_URL)`. Appwrite **rejects any URL whose hostname is not a
registered Web platform** (§2) — the check that stops this endpoint being used to send people to
an attacker's site.

So each environment needs two things to agree:

| Environment | `VITE_SITE_URL` | Web platform to register |
|-------------|-----------------|--------------------------|
| Local dev   | blank (defaults to `http://localhost:5173`) | `localhost` |
| Preview     | the preview origin | that preview hostname |
| Production  | `https://<your domain>` | that domain |

Setting `VITE_SITE_URL` to a host that is not registered makes password reset fail with a URL
error while everything else keeps working — so it is worth checking after each deploy.

Verified against this project on 2026-09-02, and 2026-09-03 for image transformations: with `localhost` registered, `createRecovery`
succeeds.

`/reset-password` reads `userId` and `secret` from the query string, which Appwrite appends to
the link. The secret is single-use and valid for one hour.

Email verification (`createVerification()` → `/verify-email`) is **not implemented yet**.
Accounts are usable unverified; nothing gates on `emailVerified` today.

### 8.5 What the application does

| Action | Appwrite call |
|--------|---------------|
| Sign up | `account.create()`, then `account.createEmailPasswordSession()`, then a `customer_profiles` row |
| Sign in | `account.createEmailPasswordSession()` |
| Restore session | `account.get()` — a 401 means "signed out", not an error |
| Sign out | `account.deleteSession({ sessionId: 'current' })` — this device only |
| Forgot password | `account.createRecovery()` |
| Reset password | `account.updateRecovery()` |

The profile row is written with explicit owner permissions
(`Permission.read/update/delete(Role.user(id))`). `customer_profiles` has row security on and
grants create to any signed-in user, so **without those permissions the row would be invisible
to the person it belongs to**. `ensureProfile` is idempotent and runs on every session restore,
so an account whose profile creation failed heals on the customer's next visit.

---

## 9. Admin authorization (Teams)

Admin rights are **membership of the `admins` team**, and nothing else. There is no `isAdmin`
column on any row, and there must never be one: a value the client can read is a suggestion, and
a value the client can write is a vulnerability. Every table and the media bucket grant create,
update and delete to `Team → admins` (§6, §7), so Appwrite itself checks membership on the
server for every single write.

The frontend has a matching check — `RequireAdmin`, backed by `checkAdminAccess` — but it exists
only so that customers are not shown a panel that would be useless to them, and so that staff are
not shown buttons that would fail. It runs in a browser the visitor controls and can be bypassed
by anyone willing to open devtools. Doing so gains nothing: the admin panel that appears is inert,
because every request it makes is refused by Appwrite. **Never move an authorization decision out
of the collection permissions and into the client.**

### 9.1 Create the team

1. Left sidebar → **Auth → Teams → Create team**.
2. **Name:** `Admins`
3. Click the pencil on the **Team ID** and set it to `admins` — lowercase, exactly.
   This ID is what `Role.team('admins')` in the permissions refers to; a mismatch means the
   permissions grant access to a team that does not exist, and nobody can administer anything.
4. Click **Create**.
5. If you set collection permissions before the team existed, go back through §6 now — the role
   **Team → Admins** only appears in the permission picker once the team is there.

### 9.2 Create the first administrator

The first admin is a chicken-and-egg problem: there is no admin panel to grant admin rights from,
so it is done in the Appwrite console, by whoever owns the Appwrite account.

1. **Create the person's customer account first.** They sign up on the site like anybody else at
   `/signup`, with the email address that will hold admin access. Appwrite has no way to make a
   membership for an email that has no account behind it except by sending an invitation, and
   invitations are the step that most often goes wrong (see 9.3), so it is worth doing this way.
   Confirm the account exists under **Auth → Users**.
2. Left sidebar → **Auth → Teams → Admins → Members → Create membership**.
3. In the member picker, **select the existing user** rather than typing a raw email address.
   Console versions differ: some offer a user search, some only an email field. If yours only
   takes an email, type the address of the account from step 1 — Appwrite matches it to the
   existing user.
4. **Roles:** type `owner` for the bakehouse owner. Use `manager` for staff who should administer
   the shop but not other administrators.
   These strings are informational for now: the table permissions grant on team membership, not
   on role, so `owner` and `manager` currently have identical rights. The distinction is recorded
   so it can be enforced later without re-inviting anyone.
5. Click **Create**.
6. **Verify it took effect** — this is the step people skip:

   ```
   npm run appwrite:admins
   ```

   It prints every member of the team and, for each, whether the membership is **confirmed**.
   A membership that says `INVITED — not accepted` grants nothing at all (9.3).
7. The new admin signs out and signs back in on the site. An **Admin** link appears in the header,
   and `/admin` opens. If it does not, see 9.4.

### 9.3 Invitations: the failure everyone hits

When Appwrite cannot match the address to an existing user, **Create membership** sends an
invitation email instead of creating the membership outright. That membership exists but is
**unconfirmed**, and `Role.team('admins')` matches confirmed members only.

The symptom is specific and confusing: the person can sign in, but the admin panel refuses them —
or, on some Appwrite versions, lets them in and then rejects every save with a 403. That is why
`checkAdminAccess` checks the `confirm` flag rather than trusting the team list, and why
`npm run appwrite:admins` prints it.

Two things must be right for the invitation email to work at all:

- The **redirect URL** in the invitation must be on a hostname registered as a Web platform (§2).
  An unregistered hostname is rejected outright.
- The invitee has to actually open the email and accept. Invitations to addresses that cannot
  receive mail never complete.

If an invitation is stuck, delete the membership, have the person sign up on the site normally,
and redo 9.2 against the account that now exists.

### 9.4 When a new admin still cannot get in

Work down this list in order:

| Symptom | Cause | Fix |
| --- | --- | --- |
| `npm run appwrite:admins` says `INVITED — not accepted` | The invitation was never accepted | 9.3 |
| The script says the team does not exist | Team ID is not `admins` | 9.1 step 3 |
| The script lists them as confirmed, but the site disagrees | The browser is holding a stale answer | Sign out and back in; the check is cached for five minutes |
| The site says "Admin access required" and names a different email | Signed in as the wrong account | Use **Sign in as someone else** on that screen |
| The panel opens but every save fails with 403 | Permissions were set before the team existed | Redo §6 |
| The site says "We couldn't confirm your access" | The membership check could not be completed — usually the network | Retry; this state deliberately denies access rather than guessing |

### 9.5 Removing an administrator

**Auth → Teams → Admins → Members →** delete the membership. Appwrite stops honouring
`Role.team('admins')` for that user immediately, so every admin write is refused from that moment.
The **Admin** link may linger in their navigation for up to five minutes, which is the client-side
cache; it opens a panel in which nothing works. Removing the membership is sufficient — there is
no second place to revoke, precisely because there is no second source of truth.

To revoke access completely rather than just admin rights, block the account under
**Auth → Users → (user) → Update status**.

### 9.6 What was verified

Against the live `urjas-bakehouse-prod` project, signed in as an ordinary customer account:

- `GET /teams` returns `total: 0` — a customer is on no teams.
- `GET /teams/admins` returns **404**, not the team.
- Creating a row in `products`, `categories`, `site_settings`, `product_variants`, `orders` and
  `order_items` is refused with **401 `user_unauthorized`** in every case.
- The same writes as a signed-out guest are refused identically.

That last group is the point of this section: the refusals come from Appwrite, with no frontend
involved at all.

- Team ID → `VITE_APPWRITE_TEAM_ADMINS` (value: `admins`)

---

## 10. API key (server-side only — never in the frontend)

Needed by the Appwrite Functions in §11.

1. **Settings → API keys → Create API key** (called **Integrations → API keys** in some versions).
2. **Name:** `functions-server-key`
3. **Expiration:** never (or rotate annually).
4. **Scopes** — enable only:
   - `databases.read`, `databases.write`
   - `documents.read`, `documents.write`
   - `collections.read`
   - `users.read`
   - `teams.read`
   - `files.read`
5. **Create**, then copy the secret **once** — it is shown only at creation.

> The key currently in `.env.local` does **not** hold `users.read` / `users.write`, so it can
> provision tables and read the catalogue but cannot list or delete customer accounts. That is a
> reasonable default — a provisioning key has no business touching customer accounts — but note
> that the `create-order` Function will need `users.read` to attach an order to a signed-in
> customer. Grant scopes per key rather than widening this one.
6. Store it as the `APPWRITE_API_KEY` environment variable **on the Function** (§11.4).
   Never put it in `.env`, `.env.local`, `.env.example`, the repo, or any `VITE_*` variable.
   An API key shipped to the browser gives any visitor full database access.

---

## 11. Functions

Deployed from `functions/<name>/` in this repository with the Appwrite CLI, driven
from **the repository root** — the CLI reads `appwrite.config.json` there, which
names the project and lists each function with its `path`. Running
`appwrite push function` from inside a function's own directory fails with
"Appwrite project configuration not found"; there is no config in there and there
is not meant to be one.

```bash
appwrite login
appwrite push function --all --force     # from the repository root
```

**Runtime: `node-22`.** Appwrite Cloud offers Node 16.0, 18.0, 22, 25 and 26 —
there is no Node 20 to pick. **Specification: `s-0.5vcpu-512mb`**, the only one
the free plan offers.

The root `appwrite.config.json` deliberately lists only the project and the
functions. The CLI will pull all seventeen tables into it if asked, and that
would be a second, divergent definition of the schema competing with
`scripts/appwriteSchema.mjs` — with `appwrite push` able to overwrite the live
database from a stale file. Tables stay with `npm run appwrite:setup`.

`create-order` and `stripe-webhook` are built. The rest are later phases.

**Stripe's own configuration — keys, the webhook endpoint, which events to
subscribe to, test cards and going live — is `docs/STRIPE_SETUP.md`.** This
section covers only the Appwrite side.

### 11.1 `create-order` — **built and deployed**

Source: `functions/create-order/`. Its README carries the deployment steps, the
full request and response shapes and the file-by-file layout; this section is
the configuration.

- **Runtime:** `node-22`. **Entrypoint:** `src/main.js`. **Build command:** `npm install`.
- **Function ID:** `create-order`. This is what the browser passes to
  `createExecution` — not the deployment domain.
- **Execute access:** role **Any**. Guest checkout has to work, and the function is
  the security boundary — not the ability to call it.
- **Routes:** `POST /checkout/quote` (prices a basket, writes nothing),
  `POST /checkout/order` (prices it and creates a pending order),
  `GET /health` (configuration only — it never returns a secret).

**Why a Function.** `orders` and `order_items` grant create permission to **no
role at all** (§6.2). A browser session, however authenticated, has nowhere to
write an order. The function holds a server API key, which bypasses table
permissions, and it is the only thing in the system that can produce an order
row. Price tampering is therefore structurally impossible, not merely checked
for: the client sends product ids, variant ids, flavour ids and quantities, and
a price in the request body is read by nothing.

**Environment variables**

| Variable                         | Value                                                    |
| -------------------------------- | -------------------------------------------------------- |
| `APPWRITE_FUNCTION_API_ENDPOINT` | injected by Appwrite                                     |
| `APPWRITE_FUNCTION_PROJECT_ID`   | injected by Appwrite                                     |
| `APPWRITE_API_KEY`               | **required**, set `--secret` — scopes below              |
| `APPWRITE_DATABASE_ID`           | `bakehouse`                                              |
| `ORDER_CURRENCY`                 | `CAD` (default)                                          |
| `ORDER_TIMEZONE`                 | `America/Toronto` (default)                              |

**The key needs exactly three scopes:** `tables.read`, `documents.read`,
`documents.write`. The console labels row operations `documents.*`; `rows.*` is
not a scope the picker offers. It needs no `files.*`, no `users.*`, no
`buckets.*` and no `functions.*` — a key with more than those three can do more
damage than this function ever needs to.

Set both with the CLI rather than putting them in a file:

```bash
appwrite functions create-variable --function-id create-order \
  --variable-id 'unique()' --key APPWRITE_API_KEY --value "<key>" --secret
appwrite functions create-variable --function-id create-order \
  --variable-id 'unique()' --key APPWRITE_DATABASE_ID --value bakehouse
```

`--secret` means nothing can read the value back afterwards — only the function
can, at runtime.

Table ids default to the ids in §5 and need setting only for a differently
provisioned project — the README lists the ten variable names.

Afterwards, put the function's id in `.env.local` as
`VITE_APPWRITE_FUNCTION_CREATE_ORDER` and restart the dev server. Until that is
set, checkout reports that it is not available rather than failing obscurely.

**How order numbers cannot collide.** Three independent layers:

1. `counters/order_number_<year>` is incremented with `incrementRowColumn`, which
   is a single atomic `UPDATE … SET value = value + 1` in the database, not a
   read-modify-write in the function. Fifty concurrent increments against this
   project returned fifty distinct values.
2. `orders.orderNumber` carries a **unique index**. If layer 1 were ever wrong —
   a restored backup that rewound the counter, a hand-edited row — the second
   order to claim a number is refused rather than written.
3. The function retries with a fresh number, a bounded number of times.

The sequence has **gaps**: a number is claimed before the order is written and is
not returned to the pool if that write fails. That is the correct trade — a gap
is a curiosity, a duplicate is a wrong receipt.

The number is not a secret. `UB-2026-00126` is one more than the last one, so
anybody can name a number that exists and the count of orders taken is legible
from any receipt. Nothing is reachable by order number alone: `orders` rows carry
per-row read permission for their buyer, and a guest lookup (§11.6) must require
the number **and** the email address.

**How stock cannot oversell.** `decrementRowColumn` with `min: 0` is an atomic
floor. Two customers racing for the last cake do not both pass a check — the
second decrement is refused with a 400 and its transaction never commits.
Verified: the refused decrement leaves the value untouched, and a two-way race
for the last two cakes produced exactly one order and a stock of zero, never
a negative.

**Why the whole order commits together.** Appwrite supports transactions, and
this project was verified to have them: a staged row is invisible to a reader
outside the transaction, a rolled-back one never appears, and a unique-index
violation is refused at commit with a 409 rather than written. The `orders` row,
every `order_items` row, every stock decrement and the slot booking are staged in
one transaction. There is no state in which an order exists with three of its
five items, or stock is taken for an order that was never created.

**Identity.** A signed-in customer's browser mints a JWT (`account.createJWT()`,
fifteen minutes) and sends it as `x-ub-session-jwt`; the function verifies it
with Appwrite and believes only the answer. `x-appwrite-user-id` is deliberately
not read — the guarantee behind it depends on how the execution was triggered,
and being wrong means filing one customer's order under another account. No
token is a guest order; an *invalid* token is a 401 rather than a silent
downgrade to guest.

### 11.2 Payment, and where it lives

There is **no `stripe-payment-intent` function**, and there will not be. An
earlier draft of this plan assumed Stripe Elements — a card form on our own page,
backed by a PaymentIntent and a publishable key in the bundle. The build uses
**Stripe Checkout** instead: `create-order` creates a session and returns a URL,
and the browser redirects to a page Stripe hosts.

That removes a function, a dependency (`@stripe/stripe-js`), a credential in the
bundle, and every card field from this codebase. The browser needs **no Stripe
key of any kind** — not even the publishable one.

Session creation therefore lives in `create-order` (`src/stripe.js`), where the
authoritative total already is. It is created **after** the order commits: if
Stripe is reachable and our database is not, a customer must not end up on a
payment page for an order nobody recorded.

### 11.3 `stripe-webhook` — **built**

Source: `functions/stripe-webhook/`, and its README carries the event table and
the idempotency reasoning.

- **Trigger:** HTTP. **Execute access: role `any`** — Stripe's servers hold no
  Appwrite session. The signature is the authentication; the ability to call the
  URL is not meant to be a barrier.
- **Runtime:** `node-22`. **Entrypoint:** `src/main.js`.
- **The only thing that may mark an order paid.** Not the browser, not the URL
  Stripe redirects to. A `paymentStatus` of `paid` means a signature-verified
  event said so.
- **Handles six events:** `checkout.session.completed`,
  `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `checkout.session.expired`,
  `payment_intent.payment_failed`, `charge.refunded`. Anything else is answered
  200 and ignored — a non-2xx tells Stripe to retry, and retrying an event nobody
  will act on just fills the dashboard with meaningless failures.
- **Idempotent by claim.** The event id is claimed in `webhook_events` before any
  work starts; `createRow` with an explicit row id is exclusive, so a duplicate
  delivery does nothing. The claim is a **lock, not a receipt**: if the work
  fails it is deleted, so Stripe's retry can do it properly.
- **Env vars:** `APPWRITE_API_KEY`, `APPWRITE_DATABASE_ID`, `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET` — all four required, all four secret.

Which events to subscribe to and where the signing secret comes from:
`docs/STRIPE_SETUP.md` §5 and §6.

### 11.4 `send-order-email`

- **Trigger:** event `databases.*.collections.orders.documents.*.create` and status-change updates.
- Sends the customer confirmation and a new-order alert to the bakery.
- **Env vars:** `EMAIL_PROVIDER_API_KEY` (Resend/SendGrid), `EMAIL_FROM`, `BAKERY_NOTIFY_EMAIL`.

### 11.5 `admin-metrics` _(optional, when order volume grows)_

- Scheduled (CRON, e.g. `*/15 * * * *`) rollup of dashboard KPIs into a `metrics_daily`
  document so the admin dashboard reads one document instead of scanning orders.

### 11.6 `guest-order-lookup` _(optional)_

- Returns a guest order given `orderNumber` + `email`, so guests can view an order without an
  account.

**Setting Function env vars:** Functions → `<function>` → **Settings → Environment variables →
Create variable**. These are server-side only and are never exposed to the browser.

---

## 12. Environment variables

`.env.example` in the repository root is the authoritative list. Copy it to `.env.local`
(gitignored) and fill in real values.

### Frontend (safe to expose — they are public identifiers)

| Variable                                                                  | Where the value comes from                                                                  |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `VITE_APPWRITE_ENDPOINT`                                                  | §3 — project **Settings → API Endpoint**                                                    |
| `VITE_APPWRITE_PROJECT_ID`                                                | §3 — project **Settings → Project ID**                                                      |
| `VITE_APPWRITE_DATABASE_ID`                                               | §4 — `bakehouse`                                                                            |
| `VITE_APPWRITE_COLLECTION_PRODUCTS`                                       | §5.2 — `products`                                                                           |
| `VITE_APPWRITE_COLLECTION_PRODUCT_IMAGES`                                 | §5.3 — `product_images`                                                                     |
| `VITE_APPWRITE_COLLECTION_CAKE_FLAVOURS`                                  | §5.4 — `cake_flavours`                                                                      |
| `VITE_APPWRITE_COLLECTION_PRODUCT_VARIANTS`                               | §5.6 — `product_variants`                                                                   |
| `VITE_APPWRITE_COLLECTION_PRODUCT_FLAVOURS`                               | §5.5 — `product_flavours`                                                                   |
| `VITE_APPWRITE_COLLECTION_CATEGORIES`                                     | §5.1 — `categories`                                                                         |
| `VITE_APPWRITE_COLLECTION_ORDERS`                                         | §5.7 — `orders`                                                                             |
| `VITE_APPWRITE_COLLECTION_ORDER_ITEMS`                                    | §5.8 — `order_items`                                                                        |
| `VITE_APPWRITE_COLLECTION_CUSTOMER_PROFILES`                              | §5.9 — `customer_profiles`                                                                  |
| `VITE_APPWRITE_COLLECTION_ADDRESSES`                                      | §5.10 — `addresses`                                                                         |
| `VITE_APPWRITE_COLLECTION_PICKUP_SLOTS`                                   | §5.11 — `pickup_slots`                                                                      |
| `VITE_APPWRITE_COLLECTION_TESTIMONIALS`                                   | §5.12 — `testimonials`                                                                      |
| `VITE_APPWRITE_COLLECTION_CONTENT_BLOCKS`                                 | §5.13 — `content_blocks`                                                                    |
| `VITE_APPWRITE_COLLECTION_PAGES`                                          | §5.14 — `pages`                                                                             |
| `VITE_APPWRITE_COLLECTION_SITE_SETTINGS`                                  | §5.15 — `site_settings`                                                                     |
| `VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES`                               | §5.16 — `contact_messages`                                                                  |
| `VITE_APPWRITE_BUCKET_MEDIA`                                              | §7.2 — `bakehouse-media`                                                                    |
| `VITE_APPWRITE_BUCKET_PRODUCT_IMAGES`, `_CONTENT_IMAGES`, `_BRAND_ASSETS` | §7.4 — leave blank; each falls back to the bucket above                                     |
| `VITE_APPWRITE_TEAM_ADMINS`                                               | §9 — `admins`                                                                               |
| `VITE_APPWRITE_FUNCTION_CREATE_ORDER`                                     | §11.1 — Functions → `<function>` → Settings → Function ID                                   |
| `VITE_STRIPE_PUBLISHABLE_KEY`                                             | Stripe Dashboard → Developers → API keys → **Publishable** key (`pk_…`) — Stripe phase only |
| `VITE_SITE_URL`                                                           | Your deployed origin, e.g. `https://urjasbakehouse.com`                                     |
| `VITE_CURRENCY`                                                           | `CAD`                                                                                       |
| `VITE_ENABLE_PAYMENTS`                                                    | `false` until the Stripe phase                                                              |

### Function environments (set with the CLI or in the console, never in a file)

**`create-order`** — `APPWRITE_API_KEY` (scopes `tables.read`,
`documents.read`, `documents.write`), `APPWRITE_DATABASE_ID`, and for card
payment `STRIPE_SECRET_KEY` and `SITE_URL`. Optionally `ORDER_CURRENCY` and
`ORDER_TIMEZONE`.

**`stripe-webhook`** — `APPWRITE_API_KEY`, `APPWRITE_DATABASE_ID`,
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.

Appwrite injects `APPWRITE_FUNCTION_API_ENDPOINT` and
`APPWRITE_FUNCTION_PROJECT_ID` itself. Full lists in §11.1, §11.3 and each
function's README.

**No Stripe key is ever prefixed `VITE_`.** With Stripe Checkout the browser
needs no Stripe credential at all — not even the publishable key. The
`VITE_STRIPE_PUBLISHABLE_KEY` line in `.env.example` is a leftover from the
earlier Elements plan and stays empty.

`GET /health` on the deployed function reports which of these are missing, by
name, and never reports what any of them is set to.

### Server-side only (NEVER prefixed `VITE_`, never committed)

Set these as **Appwrite Function environment variables** (§11.4) or in your CI secret store:

| Variable                                                           | Source                                                                                    |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `APPWRITE_API_KEY`                                                 | §10 — shown once at key creation                                                          |
| `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_DATABASE_ID` | same values as the `VITE_` equivalents                                                    |
| `STRIPE_SECRET_KEY`                                                | Stripe Dashboard → Developers → API keys → **Secret** key (`sk_…`)                        |
| `STRIPE_WEBHOOK_SECRET`                                            | Stripe Dashboard → Developers → Webhooks → your endpoint → **Signing secret** (`whsec_…`) |
| `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `BAKERY_NOTIFY_EMAIL`      | Your transactional email provider                                                         |

> Anything prefixed `VITE_` is compiled into the JavaScript bundle and is readable by anyone
> who opens the site. Treat that prefix as "publish this to the internet".

---

## 13. Verification checklist

After completing every section, confirm:

- [ ] `localhost` is registered as a Web platform.
- [ ] All tables exist (`npm run appwrite:setup` reports `0 failed`).
- [ ] All 17 tables exist with the exact IDs above.
- [ ] Every required attribute shows status **available** (not "processing" or "failed").
- [ ] Every index shows status **available**.
- [ ] `orders` and `order_items` have an **empty Create permission** and Document Security **on**.
- [ ] `counters` has **no** permissions at all.
- [ ] The `admins` team exists with at least one **confirmed** member — verify with
      `npm run appwrite:admins`, which prints the member list and flags unaccepted invitations.
- [ ] A signed-in non-admin account is refused a write to `products` (attempt it and confirm
      Appwrite answers 401 `user_unauthorized`). This is the check that proves the boundary is
      the database and not the browser.
- [ ] The `bakehouse-media` bucket exists with **Read = Any** and admin create/update/delete.
- [ ] `site_settings` has one document with ID `default`.
- [ ] `counters` has a document `order_number_<current year>`.
- [ ] The API key secret is stored only in Function environment variables.
- [ ] `.env.local` is filled in and is **not** tracked by git.
- [ ] `APPWRITE_API_KEY` appears **only** without a `VITE_` prefix — confirm with
      `grep -r "VITE_.*API_KEY" .env.local` returning nothing.

Track progress in `docs/CONFIGURATION_STATUS.md`.

---

## 14. Free-plan limits that shape this project

Verified against this project on 2026-09-02, and 2026-09-03 for image transformations:

| Resource                | Free plan          | Effect here                                                                                                                   |
| ----------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| **Databases**           | **1**              | The single `bakehouse` database holds all 17 tables. No dev/prod split inside one project — use a second project for staging. |
| **Buckets**             | **1**              | §7. One `bakehouse-media` bucket, roles distinguished by file-id prefix.                                                      |
| **Tables per database** | Not hit — 17 exist | —                                                                                                                             |
| **Image transformations** | **Blocked**      | §7.6. `/preview` returns 403 for everyone; the app serves originals through `/view` and emits no `srcSet`. |

Not yet verified, and worth confirming in the console before relying on them:

- **Functions.** The architecture depends on a `create-order` Function being the only writer to
  `orders` (§11, IMPLEMENTATION_PLAN §12). If Functions are unavailable or too limited on the free
  plan, order creation has to move — either to the paid plan or to a small server-side endpoint
  hosted alongside the frontend. It cannot move into the browser: that would require giving
  browsers create permission on `orders`, which is exactly what makes price tampering possible.
- **Storage total and bandwidth.** Product photography is the only material consumer, and it matters
  more than it otherwise would: with transformations blocked, every visitor downloads full-size
  originals.
- **Executions per month**, if Functions are used.
