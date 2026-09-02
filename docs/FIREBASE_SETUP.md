# Firebase Setup — Urja's Bakehouse

Step-by-step provisioning guide, written as a direct alternative to
`docs/APPWRITE_SETUP.md`. Both documents provision the **same application**: same
collections, same fields, same permission model, same functions. Pick one.

**A comparison of the two, and a recommendation, is in §16.** If you have not chosen a
backend yet, read that first — the rest of this document assumes Firebase.

> **Portability note.** Collection names, field names and domain types are kept identical
> across both guides on purpose. The application talks to
> `productRepository` / `categoryRepository` interfaces (see
> `src/features/*/api/`), so the backend is swapped by writing one new implementation of
> those interfaces. Choosing wrong is recoverable; it is not a one-way door.

**Golden rule:** unlike Appwrite, the Firebase **web config values are not secrets** — they
are public identifiers, and Google intends them to ship in your bundle. Security comes from
**Firestore and Storage rules**, not from hiding the config. What must never reach the
browser is a **service account key**. See §10 and §12.

---

## 1. Create the Firebase project

1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. Click **Create a project**.
3. **Project name:** `urjas-bakehouse-prod`
   Firebase derives a **Project ID** from it (e.g. `urjas-bakehouse-prod-4f1a`). Click the
   pencil to edit it while you still can — **the Project ID is permanent**.
4. **Google Analytics:** optional. Turn it **off** for now; it can be added later and it
   drags in a consent obligation you do not need yet.
5. Click **Create project** and wait for provisioning.

**Recommended:** repeat for `urjas-bakehouse-dev`. Firebase has no per-project "environments",
so a second project is the only clean separation between test orders and live ones. Every
section below is then performed twice.

> **Billing plan.** The free **Spark** plan covers Firestore, Auth and Storage, but **Cloud
> Functions require the pay-as-you-go Blaze plan**. Since order creation must happen
> server-side (§11.1), Blaze is effectively mandatory before launch. Blaze includes the same
> free monthly quotas — a bakery's volume will likely cost a few dollars a month — but set a
> **budget alert** under **Project settings → Usage and billing** on day one.

---

## 2. Register the Web app and authorize domains

### 2.1 Register the app
1. On the project **Overview** page, click the **Web** icon (`</>`).
2. **App nickname:** `Urja's Bakehouse Web`
3. Leave **Firebase Hosting** unticked for now (see §14 — you may prefer Cloudflare Pages).
4. Click **Register app**. The console shows a `firebaseConfig` object — copy it; §3 maps
   each value to an environment variable.

### 2.2 Authorize the domains that may sign users in
This is the Firebase equivalent of Appwrite's Web platforms. Without it, authentication is
rejected on that host.

**Authentication → Settings → Authorized domains → Add domain:**

| Domain | Notes |
|--------|-------|
| `localhost` | Present by default |
| `<project-id>.firebaseapp.com` | Present by default |
| `<project-id>.web.app` | Present by default |
| `urjasbakehouse.com` | Your production domain |
| `www.urjasbakehouse.com` | |
| `<your-preview-host>` | e.g. a Cloudflare Pages or Netlify preview domain |

> Firestore and Storage are reached over the Google APIs endpoint and are **not** subject to
> a per-origin allowlist, so unlike Appwrite there is no CORS step for data access. Only
> **Auth** cares about the domain. Abuse protection is handled by **App Check** (§15) instead.

---

## 3. Find the Firebase config values

**Project settings** (gear icon) **→ General → Your apps → SDK setup and configuration →
Config.**

| Config key | Environment variable | Notes |
|-----------|---------------------|-------|
| `apiKey` | `VITE_FIREBASE_API_KEY` | **Not a secret.** It identifies the project to Google's APIs; it grants nothing on its own. |
| `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` | `<project-id>.firebaseapp.com` |
| `projectId` | `VITE_FIREBASE_PROJECT_ID` | |
| `storageBucket` | `VITE_FIREBASE_STORAGE_BUCKET` | e.g. `<project-id>.firebasestorage.app` |
| `messagingSenderId` | `VITE_FIREBASE_MESSAGING_SENDER_ID` | |
| `appId` | `VITE_FIREBASE_APP_ID` | |
| `measurementId` | `VITE_FIREBASE_MEASUREMENT_ID` | Only if Analytics is enabled; optional |

**Why the API key is safe to publish:** it is a project identifier, not a credential. Anyone
can read it out of any Firebase site's bundle. All access is decided by the Firestore and
Storage rules in §6 and §7 and by the signed-in user's token. If your rules are wrong, hiding
the key would not have saved you; if they are right, publishing it costs nothing.

---

## 4. Create Firestore

1. Left sidebar → **Build → Firestore Database → Create database**.
2. **Mode:** choose **Production mode** (deny-all). Test mode leaves the database world-writable
   for 30 days, which is exactly the kind of thing that gets forgotten.
3. **Location:** pick the closest region to Toronto — `northamerica-northeast2` (Toronto) if
   offered, otherwise `northamerica-northeast1` (Montréal).
   **This is permanent.** It cannot be changed without recreating the project.
4. Click **Create**.

Then install the CLI, which is how rules and indexes are deployed:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore functions storage emulators   # run in the repo root
```

This writes `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` and
`storage.rules`. **Commit all of them** — rules are application code and belong under review,
not clicked into a console.

---

## 5. Collections

Firestore is schemaless: you do not declare fields ahead of time, and a document is created
the moment it is written. That means the tables below are a **contract**, not a console form —
it is enforced in three places, and all three matter:

1. **Security rules** (§6) reject writes with missing or wrong-typed fields.
2. **Zod schemas** in `src/lib/validation/` validate at the application boundary, both when
   writing and when reading.
3. **TypeScript domain types** (already written, in `src/features/*/types.ts`).

Collection IDs match the Appwrite guide exactly, so the application code is identical either
way.

**Firestore type cheat sheet**

| Table says | Firestore type | Notes |
|-----------|----------------|-------|
| `string` | string | No length limit is enforced by the database; cap it in rules and zod. |
| `number` | number | **All money is integer cents** (`4200` = `$42.00`). Firestore numbers are doubles — never store fractional currency. |
| `boolean` | boolean | |
| `timestamp` | timestamp | Write with `serverTimestamp()`, never a client clock. |
| `enum[a,b]` | string | Constrained by rules: `request.resource.data.status in ['a','b']`. |
| `string[]` | array of string | Query with `array-contains` / `array-contains-any`. |
| `map` | map | A nested object. Used for `openingHours`, `seo`. |

**Every document also carries** `createdAt` and `updatedAt` (timestamp), written with
`serverTimestamp()`. Firestore has no equivalent of Appwrite's automatic `$createdAt`, so
these are ordinary fields you must set — and order-by queries depend on them.

**Structural difference from the Appwrite plan.** Two relationships become **subcollections**,
which is the idiomatic Firestore modelling and removes a foreign key:

- `products/{productId}/variants/{variantId}` (was `product_variants`)
- `products/{productId}/flavours/{flavourId}` (was `product_flavours`)
- `orders/{orderId}/items/{itemId}` (was `order_items`)

The domain types do not change, so `ProductSummary`, `Order` and the repository interfaces are
untouched. Where a cross-parent query is needed (e.g. "every order item referencing product X"
for a sales report), use a **collection group query** on `items` plus a collection-group index.

---

### 5.1 `categories`

Document ID: the slug (e.g. `cheesecakes`). Using a readable ID means a category page can be
fetched by direct document read instead of a query — one read, no index.

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | string | Yes | — | "Cheesecakes" |
| `slug` | string | Yes | — | Duplicates the document ID for query convenience |
| `description` | string | No | — | Max 500 chars |
| `imageFileId` | string | No | — | Storage path, see §7 |
| `sortOrder` | number | Yes | `0` | |
| `isActive` | boolean | Yes | `true` | |
| `createdAt` / `updatedAt` | timestamp | Yes | `serverTimestamp()` | |

**Indexes:** none needed. `where('isActive','==',true).orderBy('sortOrder')` is served by
automatic single-field indexes plus one composite (§6.2).

Seed: Cheesecakes, Brownies, Gift Hampers, Cupcakes, Cakes.

---

### 5.2 `products`

Document ID: auto-generated. (Unlike categories, slugs may be renamed for SEO, and a document
ID cannot change.)

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `name` | string | Yes | — | |
| `slug` | string | Yes | — | **Must be unique** — see the note below |
| `shortDescription` | string | No | — | |
| `description` | string | No | — | |
| `categoryId` | string | Yes | — | Document ID in `categories` |
| `categoryName` | string | Yes | — | **Denormalised** so a product grid needs no join |
| `categorySlug` | string | Yes | — | Denormalised, for linking |
| `type` | enum[`standard`,`customizable`] | Yes | `standard` | |
| `basePriceCents` | number | Yes | — | Integer cents |
| `compareAtPriceCents` | number | No | — | |
| `currency` | string | Yes | `CAD` | |
| `sku` | string | No | — | |
| `stock` | number | Yes | `0` | |
| `lowStockThreshold` | number | No | `5` | |
| `trackInventory` | boolean | Yes | `true` | |
| `imageFileIds` | string[] | No | `[]` | Storage paths |
| `badges` | string[] | No | `[]` | `best_seller`, `eggless`, `handmade`, `no_preservatives`, `pickup_only` |
| `dietaryTags` | string[] | No | `[]` | `eggless`, `nut_free`, `gluten_free`, `vegetarian`, `contains_nuts`, `contains_dairy` |
| `ingredients` | string | No | — | |
| `allergens` | string | No | — | |
| `storageInfo` | string | No | — | |
| `pickupInfo` | string | No | — | |
| `isActive` | boolean | Yes | `true` | |
| `isFeatured` | boolean | Yes | `false` | |
| `isBestSeller` | boolean | Yes | `false` | |
| `sortOrder` | number | Yes | `0` | |
| `searchTerms` | string[] | No | `[]` | Lowercased name tokens — see the search note |
| `seo` | map | No | — | `{ title, description }` |
| `createdAt` / `updatedAt` | timestamp | Yes | `serverTimestamp()` | |

> **Slug uniqueness.** Firestore has no unique index. Enforce it with a companion collection
> `slugs/{slug}` holding `{ productId }`, written in the same **transaction** as the product.
> The rules then reject a create when `slugs/{slug}` already exists. This is the standard
> Firestore pattern and it is the one real piece of extra work versus Appwrite's unique index.

> **Search.** Firestore has **no full-text search** — no equivalent of Appwrite's fulltext
> index. Three options, in order of preference:
> 1. **`searchTerms` array** + `array-contains` for prefix/keyword matching. Free, adequate for
>    a catalogue of tens of products, and what this plan assumes.
> 2. The **Algolia** or **Typesense** Firebase Extension. Real search, extra cost and moving parts.
> 3. Client-side filtering of an already-cached catalogue. Fine at this size.
> For a bakery with a few dozen products, option 1 is genuinely sufficient.

---

### 5.3 `products/{productId}/variants` *(subcollection)*

Weight tiers for customizable cakes.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `label` | string | Yes | — |
| `weightGrams` | number | No | — |
| `priceCents` | number | Yes | — |
| `sku` | string | No | — |
| `stock` | number | Yes | `0` |
| `isActive` | boolean | Yes | `true` |
| `sortOrder` | number | Yes | `0` |

Also mirror the **lowest active price** onto the parent product as `basePriceCents`, written in
the same transaction. A product grid must not read every variant of every product just to show
"From $48.00" — that would turn one card into nine document reads.

---

### 5.4 `products/{productId}/flavours` *(subcollection)*

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `name` | string | Yes | — |
| `slug` | string | Yes | — |
| `priceDeltaCents` | number | Yes | `0` |
| `isActive` | boolean | Yes | `true` |
| `sortOrder` | number | Yes | `0` |

---

### 5.5 `orders`

Document ID: auto-generated. `orderNumber` is the human-facing identifier.

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `orderNumber` | string | Yes | — | `UB-YYYY-NNNNN` |
| `userId` | string \| null | Yes | `null` | `null` for guest orders |
| `email` | string | Yes | — | |
| `firstName` / `lastName` | string | Yes | — | |
| `phone` | string | Yes | — | |
| `status` | enum | Yes | `pending_payment` | `pending_payment`, `confirmed`, `preparing`, `ready`, `completed`, `cancelled`, `refunded` |
| `paymentStatus` | enum | Yes | `unpaid` | `unpaid`, `processing`, `paid`, `failed`, `refunded` |
| `paymentMethod` | enum | No | — | `stripe`, `pay_at_pickup` |
| `subtotalCents` | number | Yes | — | |
| `pickupFeeCents` | number | Yes | `0` | |
| `taxCents` | number | Yes | `0` | Stays `0` — prices are tax-inclusive |
| `discountCents` | number | Yes | `0` | |
| `totalCents` | number | Yes | — | |
| `currency` | string | Yes | `CAD` | |
| `itemCount` | number | Yes | `0` | |
| `pickupDate` | timestamp | Yes | — | |
| `pickupSlotId` | string | No | — | |
| `pickupWindow` | string | No | — | `"2:00 PM – 4:00 PM"` |
| `pickupLocation` | string | No | — | |
| `customerNote` / `adminNote` | string | No | — | |
| `marketingOptIn` | boolean | Yes | `false` | |
| `idempotencyKey` | string | Yes | — | See the note below |
| `stripePaymentIntentId` | string | No | — | |
| `stripeChargeId` | string | No | — | |
| `statusHistory` | array of map | Yes | `[]` | `{ status, at, byUid }` — the audit trail |
| `confirmedAt` / `readyAt` / `completedAt` / `cancelledAt` | timestamp | No | — | |
| `createdAt` / `updatedAt` | timestamp | Yes | `serverTimestamp()` | |

> **Idempotency.** Firestore has no unique index, so uniqueness is enforced by using the key as
> a **document ID** in a guard collection: the `createOrder` function writes
> `orderIdempotency/{idempotencyKey}` inside the same transaction as the order and fails if it
> already exists. A double-submitted checkout then cannot produce two orders.

---

### 5.6 `orders/{orderId}/items` *(subcollection)*

Snapshots taken at purchase time. Never recalculated from the live product — a later price
change must not rewrite history.

| Field | Type | Required |
|-------|------|----------|
| `productId` | string | Yes |
| `productName` | string | Yes |
| `productSlug` | string | No |
| `imageFileId` | string | No |
| `type` | enum[`standard`,`customizable`] | Yes |
| `variantId` / `variantLabel` | string | No |
| `flavourId` / `flavourLabel` | string | No |
| `message` | string | No |
| `unitPriceCents` | number | Yes |
| `quantity` | number | Yes |
| `lineTotalCents` | number | Yes |

---

### 5.7 `customer_profiles`

**Document ID must be the Firebase Auth `uid`.** That single decision means a customer's
profile is fetched with one direct read and secured with `request.auth.uid == userId` — no
query, no index, no ownership lookup.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `firstName` / `lastName` | string | Yes | — |
| `email` | string | Yes | — |
| `phone` | string | No | — |
| `marketingOptIn` | boolean | Yes | `false` |
| `stripeCustomerId` | string | No | — |
| `adminNote` | string | No | — |
| `createdAt` / `updatedAt` | timestamp | Yes | `serverTimestamp()` |

Created automatically by the `onUserCreated` function (§11.5).

---

### 5.8 `customer_profiles/{uid}/addresses` *(subcollection)*

Not used for shipping — it backs the account area's Addresses screen.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `label` | string | No | — |
| `line1` | string | Yes | — |
| `line2` | string | No | — |
| `city` / `province` | string | Yes | — |
| `postalCode` | string | Yes | — |
| `country` | string | Yes | `CA` |
| `isDefault` | boolean | Yes | `false` |

Being a subcollection of the profile, ownership is implied by the path — the rule is one line.

---

### 5.9 `pickup_slots`

Document ID: `YYYY-MM-DD_HHMM` (e.g. `2026-05-18_1400`), so a slot is addressable without a query.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `date` | timestamp | Yes | — |
| `startTime` / `endTime` | string | Yes | — | `HH:MM`, 24-hour |
| `label` | string | Yes | — | `"2:00 PM – 4:00 PM"` |
| `capacity` | number | Yes | `10` |
| `bookedCount` | number | Yes | `0` |
| `isActive` | boolean | Yes | `true` |

`bookedCount` is incremented inside the `createOrder` transaction, never by the client.

---

### 5.10 `testimonials`

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `authorName` | string | Yes | — |
| `quote` | string | Yes | — |
| `rating` | number | No | `5` | 1–5 |
| `location` | string | No | — |
| `isPublished` | boolean | Yes | `false` |
| `sortOrder` | number | Yes | `0` |

---

### 5.11 `content_blocks`

**Document ID is the key** (`home.hero`, `home.whos_urja`, `footer.columns`, …), so a block is
one direct read.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `payload` | map | Yes | — | Structured content, validated per key with zod |
| `isPublished` | boolean | Yes | `true` |
| `updatedBy` | string | No | — | Admin uid |
| `updatedAt` | timestamp | Yes | `serverTimestamp()` |

Firestore stores `payload` as a real nested map, so unlike Appwrite it does not need to be a
JSON string. Keys planned: `home.hero`, `home.categories`, `home.best_sellers`,
`home.whos_urja`, `home.badges`, `home.about`, `home.testimonials`, `footer.columns`,
`announcement.bar`.

---

### 5.12 `pages`

**Document ID is the slug** (`about`, `faq`, `ingredients`, `returns`, `privacy`, `terms`,
`pickup`).

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `title` | string | Yes | — |
| `body` | string | Yes | — | Markdown or HTML |
| `seo` | map | No | — | `{ title, description }` |
| `isPublished` | boolean | Yes | `true` |

---

### 5.13 `site_settings`

A single document with ID `default`.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `businessName` | string | Yes | `Urja's Bakehouse` |
| `pickupAddress` | string | Yes | — |
| `pickupCity` / `pickupProvince` / `pickupPostalCode` | string | No | — |
| `openingHours` | map | No | — | Real nested map, one entry per weekday |
| `contactEmail` | string | Yes | — |
| `contactPhone` | string | No | — |
| `pickupFeeCents` | number | Yes | `0` |
| `taxRateBps` | number | Yes | `0` | Basis points. Stays `0` — prices are tax-inclusive |
| `currency` | string | Yes | `CAD` |
| `orderLeadTimeHours` | number | Yes | `48` |
| `announcementText` | string | No | — |
| `announcementEnabled` | boolean | Yes | `false` |
| `social` | map | No | — | `{ instagram, facebook, tiktok, youtube }` |

---

### 5.14 `contact_messages`

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `name` | string | Yes | — |
| `email` | string | Yes | — |
| `phone` | string | No | — |
| `subject` | string | No | — |
| `message` | string | Yes | — |
| `status` | enum[`new`,`read`,`replied`,`archived`] | Yes | `new` |
| `source` | string | Yes | `contact_form` |
| `createdAt` | timestamp | Yes | `serverTimestamp()` |

---

### 5.15 `counters`, `slugs`, `orderIdempotency` *(server-only)*

Three small collections that exist to give Firestore the guarantees it lacks natively. **No
client may read or write any of them** — they are touched only by the Admin SDK inside
transactions.

| Collection | Document ID | Fields |
|-----------|-------------|--------|
| `counters` | `order_number_<year>` | `value` (number) |
| `slugs` | the slug | `productId` (string) |
| `orderIdempotency` | the idempotency key | `orderId` (string), `createdAt` (timestamp) |

Seed `counters/order_number_2026` with `{ value: 0 }`.

---

## 6. Security rules

This is the single most important section. In Appwrite, permissions are toggles in a console;
in Firebase they are **code you write, commit and deploy**. Nothing else stands between a
stranger and your database.

Write these into `firestore.rules` and deploy with `firebase deploy --only firestore:rules`.

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // ---------- helpers ----------
    function isSignedIn()      { return request.auth != null; }
    function isAdmin()         { return isSignedIn() && request.auth.token.admin == true; }
    function isUser(uid)       { return isSignedIn() && request.auth.uid == uid; }
    function incoming()        { return request.resource.data; }

    // Money must be a whole, non-negative number of cents.
    function isCents(v) {
      return v is int && v >= 0 && v <= 10000000;
    }

    function validProduct() {
      return incoming().name is string && incoming().name.size() > 0
          && incoming().name.size() <= 200
          && incoming().slug is string
          && incoming().type in ['standard', 'customizable']
          && isCents(incoming().basePriceCents)
          && incoming().stock is int && incoming().stock >= 0
          && incoming().isActive is bool;
    }

    // ---------- public catalogue ----------
    match /products/{productId} {
      allow read:   if true;
      allow create, update: if isAdmin() && validProduct();
      allow delete: if isAdmin();

      match /variants/{variantId} {
        allow read: if true;
        allow write: if isAdmin();
      }
      match /flavours/{flavourId} {
        allow read: if true;
        allow write: if isAdmin();
      }
    }

    match /categories/{categoryId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /pickup_slots/{slotId} {
      allow read: if true;
      // bookedCount is only ever changed by the Admin SDK, which bypasses rules.
      allow write: if isAdmin();
    }

    // ---------- CMS ----------
    match /content_blocks/{key}   { allow read: if true; allow write: if isAdmin(); }
    match /pages/{slug}           { allow read: if true; allow write: if isAdmin(); }
    match /site_settings/{docId}  { allow read: if true; allow write: if isAdmin(); }
    match /testimonials/{id}      {
      // Only published reviews are readable by the public.
      allow read:  if resource.data.isPublished == true || isAdmin();
      allow write: if isAdmin();
    }

    // ---------- orders ----------
    match /orders/{orderId} {
      allow read: if isAdmin()
               || (isSignedIn() && resource.data.userId == request.auth.uid);

      // No client may create an order. Only the createOrder Cloud Function,
      // which runs with the Admin SDK and bypasses these rules, may write one.
      // This is what makes price tampering and stock oversell impossible.
      allow create: if false;
      allow update, delete: if isAdmin();

      match /items/{itemId} {
        allow read: if isAdmin()
                 || (isSignedIn()
                     && get(/databases/$(database)/documents/orders/$(orderId)).data.userId
                        == request.auth.uid);
        allow write: if false;
      }
    }

    // ---------- customer data ----------
    match /customer_profiles/{uid} {
      allow read:   if isUser(uid) || isAdmin();
      allow create: if isUser(uid);
      allow update: if isUser(uid) || isAdmin();
      allow delete: if isAdmin();

      match /addresses/{addressId} {
        // Ownership is implied by the path.
        allow read, write: if isUser(uid) || isAdmin();
      }
    }

    // ---------- contact form ----------
    match /contact_messages/{id} {
      allow read: if isAdmin();
      allow create: if incoming().name is string && incoming().name.size() <= 120
                 && incoming().email is string
                 && incoming().message is string && incoming().message.size() <= 3000
                 && incoming().status == 'new';
      allow update, delete: if isAdmin();
    }

    // ---------- server-only ----------
    match /counters/{id}          { allow read, write: if false; }
    match /slugs/{slug}           { allow read, write: if false; }
    match /orderIdempotency/{key} { allow read, write: if false; }

    // Anything not matched above is denied.
    match /{document=**} { allow read, write: if false; }
  }
}
```

Notes on why this is shaped the way it is:

- **`allow create: if false` on orders is deliberate**, and is the Firebase equivalent of
  leaving Appwrite's Create permission empty. The Admin SDK bypasses rules entirely, so the
  Cloud Function can still write. A browser cannot.
- **`isAdmin()` reads a custom claim**, not a Firestore document. A claim is baked into the
  signed ID token, so checking it costs nothing; a document lookup would cost a read on
  *every single rule evaluation*.
- **The `get()` in the order-items rule does cost a read** and is billed. It is used sparingly
  and only on a path customers hit rarely.
- **The final catch-all matters.** Without it, a collection you add later and forget to write
  rules for is simply denied, which is the safe default.

### 6.1 Test the rules
Rules are code, so test them:

```bash
npm install -D @firebase/rules-unit-testing
firebase emulators:exec --only firestore "npm run test:rules"
```

Minimum tests before launch, each asserting a **denial**:
- an anonymous client cannot create an order;
- a signed-in customer cannot read another customer's order;
- a non-admin cannot write to `products`;
- nobody can read `counters`.

---

### 6.2 Composite indexes

Firestore creates a single-field index for every field automatically. A query that filters or
sorts on **more than one** field needs a composite index, and will fail at runtime without one
— with an error message containing a link that creates it. Do not rely on that link: put them
in `firestore.indexes.json` and deploy with
`firebase deploy --only firestore:indexes`, so a fresh project is correct from the first
deploy.

| Collection | Fields | Serves |
|-----------|--------|--------|
| `categories` | `isActive` ASC, `sortOrder` ASC | The category nav and homepage tiles |
| `products` | `isActive` ASC, `categoryId` ASC, `sortOrder` ASC | A category listing |
| `products` | `isActive` ASC, `categoryId` ASC, `basePriceCents` ASC | Category listing sorted by price |
| `products` | `isActive` ASC, `isBestSeller` ASC, `sortOrder` ASC | Homepage best sellers |
| `products` | `isActive` ASC, `dietaryTags` ARRAY, `basePriceCents` ASC | Dietary filter plus price sort |
| `products` | `isActive` ASC, `createdAt` DESC | "Newest first" |
| `orders` | `userId` ASC, `createdAt` DESC | A customer's order history |
| `orders` | `status` ASC, `pickupDate` ASC | The admin kitchen queue |
| `orders` | `paymentStatus` ASC, `createdAt` DESC | Unpaid-order sweeps |
| `pickup_slots` | `isActive` ASC, `date` ASC | The checkout slot picker |
| `testimonials` | `isPublished` ASC, `sortOrder` ASC | The homepage carousel |
| `contact_messages` | `status` ASC, `createdAt` DESC | The admin inbox |
| `items` (collection group) | `productId` ASC, `createdAt` DESC | Per-product sales reporting |

Two constraints that shape queries, worth knowing before writing them:

- **Range and inequality filters are limited to one field per query.** Filtering by price range
  *and* sorting by name is not possible in a single Firestore query. Sort in memory after
  fetching, or denormalise a sort key.
- **`array-contains` may appear once per query**, and `array-contains-any` accepts at most 30
  values. Filtering by several dietary tags at once therefore needs either one tag as the
  filter and the rest applied client-side, or a precomputed combination field.

Both are ordinary Firestore trade-offs, but they change how the shop page's filter bar is
built. See §16.

---

## 7. Cloud Storage

Firebase gives you **one default bucket**. Rather than creating extra buckets (a paid,
GCP-console operation), use **path prefixes** — cheaper, simpler, and the rules read better.

**Build → Storage → Get started**, choose the same region as Firestore.

| Path prefix | Contents | Read | Write |
|------------|----------|------|-------|
| `products/` | Product photography | Public | Admins |
| `content/` | CMS, hero and about imagery | Public | Admins |
| `brand/` | Logo, character art, OG images | Public | Admins |

`storage.rules`:

```
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {

    function isAdmin() {
      return request.auth != null && request.auth.token.admin == true;
    }

    function isValidImage() {
      return request.resource.size < 5 * 1024 * 1024
          && request.resource.contentType.matches('image/(jpeg|png|webp|avif)');
    }

    match /products/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin() && isValidImage();
    }

    match /content/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin() && isValidImage();
    }

    match /brand/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin()
                && request.resource.size < 10 * 1024 * 1024
                && request.resource.contentType.matches('image/.*');
    }

    match /{allPaths=**} { allow read, write: if false; }
  }
}
```

> **Image resizing.** Firebase has no on-the-fly image transformation endpoint — this is a real
> gap versus Appwrite's `/preview?width=…` URL, which the existing `ProductImage` component
> relies on. Install the **Resize Images** extension
> (`firebase ext:install firebase/storage-resize-images`), configured to emit `320,640,960,1920`
> widths in WebP. It rewrites on upload, so `src/lib/appwrite/imageUrl.ts` is replaced by a
> `firebaseImageUrl.ts` that maps a path plus a width to the generated file name. The component
> API does not change.

---

## 8. Authentication

This is where Firebase is meaningfully ahead: signup, login, email verification, password reset
and the emails that go with them are all provided.

### 8.1 Enable providers
**Build → Authentication → Get started → Sign-in method:**

1. **Email/Password** — **Enable**. Leave *Email link (passwordless)* off for v1.
2. **Google** — leave disabled; it is a one-switch addition later.
3. **Anonymous** — leave disabled. Guest checkout does not need a session.

### 8.2 What you get for free
| Flow | Firebase API | Console work |
|------|-------------|--------------|
| Sign up | `createUserWithEmailAndPassword` | none |
| Log in | `signInWithEmailAndPassword` | none |
| Log out | `signOut` | none |
| Forgot password | `sendPasswordResetEmail` | none — Firebase hosts the reset page |
| Verify email | `sendEmailVerification` | none — Firebase hosts the confirmation page |
| Change email/password | `updateEmail` / `updatePassword` | none |
| Session persistence | automatic, with token refresh | none |

Firebase hosts the password-reset and verification landing pages itself, so `/reset-password`
and `/verify-email` in the current router become optional. Keep them only if you want the flow
to stay on your own domain, which requires the custom action-URL setup in §8.4.

### 8.3 Email templates
**Authentication → Templates.** Customise the sender name, subject and body for *Email address
verification*, *Password reset* and *Email address change*.

Default emails come from `noreply@<project-id>.firebaseapp.com`. Before launch either verify a
custom domain here, or send auth emails through your own provider using the **Trigger Email**
extension. Deliverability from the default sender is adequate but unbranded.

### 8.4 Action URL (optional)
To keep reset and verification on `urjasbakehouse.com`, set **Templates → Customise action URL**
to `https://urjasbakehouse.com/auth/action`, and handle the `mode` and `oobCode` query
parameters there with `verifyPasswordResetCode` / `confirmPasswordReset` / `applyActionCode`.
More work, better branding. Not needed for v1.

### 8.5 Security settings
- **Authentication → Settings → User actions:** leave *Enable create* on; consider enabling
  **email enumeration protection**.
- **Password policy** (Identity Platform upgrade): minimum length and character requirements.
- Set the **authorized domains** from §2.2.

---

## 9. Admin authorization (custom claims)

Firebase has no Teams. Admin rights are a **custom claim** on the user's ID token, set with the
Admin SDK — never a field in Firestore that a client could read or a rule would have to fetch.

**One-off script**, run locally with a service account (§10):

```js
// scripts/grantAdmin.mjs — run with: node scripts/grantAdmin.mjs someone@example.com
import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

initializeApp({ cert: cert(process.env.GOOGLE_APPLICATION_CREDENTIALS) })

const email = process.argv[2]
const user = await getAuth().getUserByEmail(email)
await getAuth().setCustomUserClaims(user.uid, { admin: true })
console.log(`${email} is now an admin`)
```

Important operational details:

- **The claim only appears in a token issued after it is set.** The user must sign out and back
  in, or the client must call `getIdToken(true)` to force a refresh. Budget for the confusion
  this causes the first time.
- Read it client-side with `getIdTokenResult()` → `claims.admin`. That drives `RequireAdmin`.
- The **rules** are the enforcement point; the client check is convenience only.
- Claims are limited to 1000 bytes. `{ admin: true }` is fine.
- Revoke with `setCustomUserClaims(uid, { admin: false })` plus `revokeRefreshTokens(uid)`.

---

## 10. Service account key (server-side only — never in the frontend)

Needed by the Cloud Functions and the admin script.

1. **Project settings → Service accounts → Generate new private key.**
2. A JSON file downloads. **This is the real credential** — the equivalent of the Appwrite API
   key. It grants full access to the project, bypassing every rule.
3. Store it in a password manager. Never commit it; `.gitignore` already excludes `.env*`, but
   add `*serviceAccount*.json` and `.firebase/` too.
4. Point `GOOGLE_APPLICATION_CREDENTIALS` at it for local scripts.
5. **Deployed Cloud Functions do not need it** — they authenticate automatically through the
   runtime service account. The downloaded key is only for local scripts and CI.

---

## 11. Cloud Functions (needed later — not in the initial build)

Node 20, 2nd generation, deployed with `firebase deploy --only functions`. Set the region to
match Firestore (`northamerica-northeast1` or `-northeast2`).

### 11.1 `createOrder` — **callable**
- **Trigger:** `onCall`, callable by anyone (guest checkout), protected by App Check (§15).
- **Does:** inside one Firestore **transaction** — re-reads every product, variant and flavour
  in the cart; recomputes every line and the order total from database prices; validates stock
  and pickup-slot capacity; increments `counters/order_number_<year>` to produce
  `UB-YYYY-NNNNN`; writes `orders/{id}` plus the `items` subcollection; decrements stock;
  increments `bookedCount`; writes the `orderIdempotency` guard document.
- **Why:** the client must never be able to set a price, a status, or a stock level. A
  transaction gives this atomicity for free, which is genuinely cleaner than doing it by hand.
- **Returns:** `{ orderNumber, totalCents, clientSecret? }`.

### 11.2 `createPaymentIntent` — **callable** *(Stripe phase)*
Creates a Stripe PaymentIntent for the **server-computed** total in CAD and returns only the
`client_secret`. Secrets via `firebase functions:secrets:set STRIPE_SECRET_KEY`.

### 11.3 `stripeWebhook` — **HTTPS**
The only thing that marks an order paid. Verifies the signature with `STRIPE_WEBHOOK_SECRET`;
`payment_intent.succeeded` → `paymentStatus: 'paid'`, `status: 'confirmed'`;
`payment_intent.payment_failed` → `failed`; `charge.refunded` → `refunded`.

> Alternatively the **Run Payments with Stripe** extension
> (`invertase/firestore-stripe-payments`) provides checkout sessions, customers and webhook
> handling out of the box. It is built around subscriptions and its data model does not match
> an order/items schema cleanly, so for a bakery with custom cakes a hand-written function is
> the better fit. Worth knowing it exists.

### 11.4 `sendOrderEmail` — **Firestore trigger**
`onDocumentCreated('orders/{orderId}')` and an `onDocumentUpdated` for status changes. Sends
the customer confirmation and the bakery's new-order alert.

> Easiest path: the **Trigger Email from Firestore** extension
> (`firebase/firestore-send-email`). Write a document to a `mail` collection and the extension
> sends it via your SMTP provider, with templates stored in Firestore. Genuinely less work than
> writing a mailer.

### 11.5 `onUserCreated` — **Auth trigger**
`beforeUserCreated` / `onUserCreated` writes `customer_profiles/{uid}` so a profile always
exists for a signed-in user. Removes a whole class of "profile not found" branches from the UI.

### 11.6 `adminMetrics` — **scheduled** *(optional)*
A `onSchedule('every 15 minutes')` rollup into `metrics/daily_<date>`, so the admin dashboard
reads one document instead of scanning orders. Worth adding sooner than under Appwrite,
because Firestore bills per document read.

### 11.7 `guestOrderLookup` — **callable** *(optional)*
Returns a guest order given `orderNumber` + `email`, so guests can track an order without an
account.

---

## 12. Environment variables

### Frontend (public identifiers — safe in the bundle)

| Variable | Where the value comes from |
|----------|---------------------------|
| `VITE_FIREBASE_API_KEY` | §3 — Project settings → General → SDK config |
| `VITE_FIREBASE_AUTH_DOMAIN` | §3 |
| `VITE_FIREBASE_PROJECT_ID` | §3 |
| `VITE_FIREBASE_STORAGE_BUCKET` | §3 |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | §3 |
| `VITE_FIREBASE_APP_ID` | §3 |
| `VITE_FIREBASE_MEASUREMENT_ID` | §3 — only if Analytics is enabled |
| `VITE_FIREBASE_FUNCTIONS_REGION` | The region chosen in §11, e.g. `northamerica-northeast1` |
| `VITE_FIREBASE_APPCHECK_SITE_KEY` | §15 — reCAPTCHA Enterprise site key |
| `VITE_USE_FIREBASE_EMULATORS` | `true` locally, unset elsewhere (§13) |
| `VITE_SITE_URL` | Your deployed origin |
| `VITE_CURRENCY` | `CAD` |
| `VITE_ENABLE_PAYMENTS` | `false` until the Stripe phase |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe Dashboard → API keys → Publishable (`pk_…`) |

There are **no collection or bucket ID variables** — unlike Appwrite, Firestore paths are
literal strings (`'products'`), so they live in a `collections.ts` constants file instead.

### Server-side only (never `VITE_`, never committed)

Set with `firebase functions:secrets:set <NAME>`, which stores them in Secret Manager:

| Variable | Source |
|----------|--------|
| `GOOGLE_APPLICATION_CREDENTIALS` | §10 — local scripts and CI only |
| `STRIPE_SECRET_KEY` | Stripe Dashboard → API keys → Secret (`sk_…`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe Dashboard → Webhooks → Signing secret (`whsec_…`) |
| `SMTP_CONNECTION_URI` | Your email provider, for the Trigger Email extension |
| `BAKERY_NOTIFY_EMAIL` | The address new-order alerts go to |

---

## 13. Local development with the Emulator Suite

Firebase's strongest practical advantage over Appwrite. `firebase init emulators` then:

```bash
firebase emulators:start   # Firestore, Auth, Functions, Storage + a local UI on :4000
```

In `src/lib/firebase/client.ts`, connect when `VITE_USE_FIREBASE_EMULATORS === 'true'`:

```ts
if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  connectStorageEmulator(storage, '127.0.0.1', 9199)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
```

This gives you a full offline backend: no cloud project needed to develop, no risk of a test
order reaching production, seed data via `firebase emulators:start --import ./seed`, and rules
tests that run in CI. Appwrite's equivalent is self-hosting via Docker, which is heavier.

---

## 14. Deployment notes

- **Hosting is optional.** Firebase Hosting works well (`firebase deploy --only hosting`,
  automatic SPA rewrite, free SSL), but Cloudflare Pages or Netlify are equally fine — Firebase
  services are reached over HTTPS from anywhere. Choose on preview-deploy quality and CI, not
  on backend affinity.
- If you do use Firebase Hosting, set the SPA rewrite in `firebase.json`:
  `"rewrites": [{ "source": "**", "destination": "/index.html" }]`.
- **Two projects, two deploy targets.** `firebase use --add` maps aliases (`dev`, `prod`) so
  `firebase deploy -P prod` is explicit.
- **Rules and indexes deploy separately from the app.** A schema change is a two-part release;
  deploy rules and indexes *first*, then the app.

---

## 15. App Check (abuse protection)

Because there is no origin allowlist for Firestore, anyone who copies your config can call your
project from anywhere. App Check closes that gap by attesting that requests come from your real
app.

1. **Build → App Check → Register** the web app with **reCAPTCHA Enterprise**.
2. Copy the site key → `VITE_FIREBASE_APPCHECK_SITE_KEY`.
3. Initialise it in the Firebase client before any other call.
4. Run in **monitoring mode** for a week, confirm legitimate traffic is passing, then
   **enforce** for Firestore, Storage and Functions.

Do this before launch, not after. It is also what protects the `createOrder` callable and the
public contact form from scripted abuse.

---

## 16. Firebase or Appwrite — how to choose

Both plans deliver the same product. The differences that actually matter for this project:

| | **Firebase** | **Appwrite** |
|---|---|---|
| Auth flows (signup, login, reset, verify) | Complete, including hosted reset/verify pages and emails | Complete, but you build the reset/verify pages |
| Schema enforcement | None in the database; enforced in rules + zod | Typed attributes, required flags, enum and size validation in the database |
| Unique constraints | **Not supported** — needs guard collections and transactions (slug, idempotency) | Unique indexes, one checkbox |
| Full-text search | **Not supported** — needs a token array or Algolia/Typesense | Built-in fulltext index |
| Pagination | Cursor only — **no offset**, so `?page=3` needs rethinking as "load more" or cursor tokens | `limit` + `offset`, so numbered pages work directly |
| Permissions | Rules as code: powerful, testable, reviewable — and entirely your responsibility | Console toggles plus per-document ACLs: faster to set up, less expressive |
| Image resizing | Extension, generates fixed sizes on upload | On-the-fly `/preview?width=…` URLs |
| Local development | **Emulator Suite** — full offline stack, seedable, testable in CI | Docker self-host, heavier |
| Transactions | First-class, and exactly what `createOrder` wants | Available, less ergonomic |
| Email sending | Trigger Email extension, or bring your own SMTP | Messaging, or bring your own SMTP |
| Pricing model | Per document read/write — cheap here, but a careless query is a bill | Flat tiers, more predictable |
| Vendor lock-in | Higher — rules, extensions and functions are Google-specific | Lower — open source, self-hostable |
| Maturity of ecosystem | Very large; almost every problem is answered somewhere | Smaller but active |

**What it comes down to for this project.**

Choose **Firebase** if the auth flows and the Emulator Suite are what you value most, and you
are comfortable that data integrity lives in rules and zod rather than in the database. The
`createOrder` transaction is genuinely nicer to write, and the hosted password-reset flow
removes two screens from the build.

Choose **Appwrite** if you would rather the database enforce the schema — required fields,
enums, sizes, unique slugs — and you want numbered pagination and product search without extra
services. The permission model is less powerful but much harder to get catastrophically wrong.

**My recommendation: Appwrite, narrowly.** Three specific reasons, all about this project
rather than the platforms in general:

1. **Numbered pagination is in the design.** `Assets/Website plan.png` shows a shop page with
   pages 1, 2, 3. Firestore cannot do offset pagination; that design would have to become
   "load more", or carry cursor tokens in the URL.
2. **Product search is expected.** There is a search control in the header of every screen in
   the plan. Appwrite indexes it; Firebase needs either a compromise or a paid search service.
3. **Schema enforcement is worth more than it sounds** for a catalogue edited by a
   non-technical owner through an admin panel. A typed `enum` and a required field stop a bad
   product document at the database, not at whichever code path forgot to validate.

None of these are fatal for Firebase, and the auth savings are real. But they are three
concrete costs against one convenience, on a project where the design is already drawn.

**If you pick Firebase**, the follow-up work is: replace `src/lib/appwrite/imageUrl.ts` with a
Firebase equivalent, write `firebaseProductRepository` / `firebaseCategoryRepository`, and
change the pagination and search sections of `docs/IMPLEMENTATION_PLAN.md`. Everything already
built — the design system, the image components, the homepage, the repository interfaces — is
untouched either way.

---

## 17. Verification checklist

- [ ] Two projects exist (`dev` and `prod`), with the Project IDs recorded.
- [ ] Web app registered; config values copied into `.env.local`.
- [ ] `localhost` and the production domain are in **Authorized domains**.
- [ ] Firestore created in **production mode**, in a Canadian region.
- [ ] `firestore.rules` deployed, and the catch-all deny is present.
- [ ] Rules tests pass: guest cannot create an order; customer cannot read another's order;
      non-admin cannot write products; nobody can read `counters`.
- [ ] Composite indexes deployed from `firestore.indexes.json`.
- [ ] Storage enabled; `storage.rules` deployed; Resize Images extension installed.
- [ ] Email/Password sign-in enabled; templates branded.
- [ ] At least one admin has the `admin: true` custom claim, verified by signing out and in.
- [ ] Service account key stored in a password manager, **not** in the repo.
- [ ] `site_settings/default` seeded; `counters/order_number_<year>` seeded at `0`.
- [ ] Blaze plan enabled with a **budget alert** set.
- [ ] App Check registered and enforcing.
- [ ] Emulator Suite runs locally and the app connects to it.

Track progress in `docs/CONFIGURATION_STATUS.md`.
