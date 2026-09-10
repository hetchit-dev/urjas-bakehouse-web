# Configuration Status — Urja's Bakehouse

Living checklist of what is configured and what is still outstanding.

**Update this file whenever you provision something.** Record *status* and *where a value
lives* — **never record the value itself**.

> **No secrets in this file.** No API keys, no Stripe keys, no passwords, no session tokens,
> no `.env` contents. If a value must be shared, share it through a password manager and note
> here only that it exists and who holds it.

**Legend:** ☐ not started · ◐ in progress · ☑ done · ⊘ not applicable / deferred

**Last reviewed:** 2026-09-02 · **Reviewed by:** _(name)_

---

## 1. Repository & tooling

| Item | Status | Notes |
|------|--------|-------|
| Git repository initialised | ☑ | Local repo created, default branch `main`. |
| GitHub remote configured | ☑ | `github.com/hetchit-dev/urjas-bakehouse-web` |
| Initial commit pushed | ☑ | `main` pushed to `origin`; branch tracking set. |
| `.gitignore` | ☑ | Ignores `node_modules`, `dist`, `.env*` (keeps `.env.example`), `.DS_Store`. |
| `.env.example` | ☑ | Committed. Contains **names only**, no values. |
| `.env.local` created locally | ☐ | Gitignored. Each developer creates their own. |
| Planning docs | ☑ | `IMPLEMENTATION_PLAN.md`, `APPWRITE_SETUP.md`, this file. |
| Vite + React + TypeScript scaffold | ☑ | Vite 8, React 19, TypeScript 5.9 strict. `build`, `typecheck` and `lint` all pass. |
| Brand tokens + global CSS + reset | ☑ | `src/styles/tokens.css` — colour, type, spacing, borders, radii, shadows, breakpoints, transitions, z-index, content widths. |
| Design system primitives | ☑ | 16 components in `src/components/ui`, `layout` and `feedback`. Gallery at `/dev/design-system` (dev build only). |
| ESLint | ☑ | Flat config: typescript-eslint (type-checked), react-hooks, jsx-a11y. |
| Prettier | ☐ | Not installed — formatting by hand until a config is agreed. |
| Routing, layouts, boundaries | ☑ | React Router 7; root/account/admin layouts; error + loading boundaries; 404; scroll restoration. |
| Route placeholders (21 routes) | ☑ | Adds /pickup, /faq, /privacy, /terms so every footer link resolves. |
| Appwrite client foundation | ☑ | `src/lib/appwrite/` — lazy client, Account, TablesDB, Storage, Teams; centralised config; typed error mapping. |
| Catalogue models + validation | ☑ | Domain types and zod schemas in `src/features/products/`. Money is integer cents throughout. |
| Appwrite provisioning script | ☑ | `npm run appwrite:setup` — all 17 tables, 170 columns, 43 indexes and the media bucket, idempotent. Verified against the live project: 0 failed. |
| Public header + navigation | ☑ | Sticky, responsive, mobile drawer with focus trap. Search and cart are UI-only hooks. |
| Public footer | ☑ | Brand / Shop / Information / Help / Follow. Business details are bracketed placeholders. |
| Homepage: hero | ☑ | Split/stacked, both CTAs, decorative CSS+SVG only. |
| Homepage: Shop by Category | ☑ | Reusable `CategoryCard`, five categories via repository. |
| Homepage: Best Sellers | ☑ | Reusable `ProductCard`, `ProductGrid`, `PriceDisplay`. |
| Homepage: What's Baking rail | ☑ | Scroll-snap rail, keyboard-focusable labelled region. |
| Homepage: Celebration Cakes CTA | ☑ | The page's one dark band. |
| Homepage: storytelling sections | ☑ | Who's Urja?, About, Pickup Only. Copy is bracketed placeholder — no biography invented. |
| Homepage: qualities / testimonials / social / final CTA | ☑ | Testimonials are visibly marked demo data. |
| TanStack Query | ☑ | v5. One `QueryClient` in `src/lib/query/`. Replaced `useAsyncData`, which has been deleted. |
| Catalogue repositories (Appwrite) | ☑ | `appwriteProductRepository` / `appwriteCategoryRepository`. Query shapes verified against the live schema — no index or attribute errors. |
| Shop listing (`/shop`, `/shop/:category`) | ☑ | One `CatalogView` for both. Category filter, sort, availability + dietary filters, loading/empty/error states. Filter state lives in the URL. |
| Product detail (standard products) | ☑ | Breadcrumbs, gallery, price, availability, quantity, ingredients, allergens, serving, storage, pickup notice, Add to Cart UI. |
| Cake configuration UI (weight + flavour) | ☑ | `CakeFlavourSelector`, `CakeWeightSelector`, `CakeMessageField`, `CakeConfigurator`. Options come from `product_variants` / `product_flavours` — never the catalogue-wide weight list. |
| Cart store + persistence | ☑ | `useSyncExternalStore` + zod-validated `localStorage`. No new dependency; see IMPLEMENTATION_PLAN §10.2 for why not Zustand. |
| Cart UI (badge, drawer, `/cart`) | ☑ | Drawer and page share `CartLineItem` and `CartSummary`. `Drawer` shell shared with `MobileNav`. |
| Customer authentication | ☑ | Signup, login, logout, session restore, forgot/reset password. `AuthProvider` + `RequireAuth`. Verified end to end against the live project. |
| Customer profile rows | ☑ | Created at signup with owner permissions; `ensureProfile` heals a missing row on the next session restore. |
| Email verification | ☐ | Accounts are usable unverified; nothing gates on `emailVerified`. Setup guide §8.4. |
| Admin cake products | ☑ | Weight tiers with their own price, SKU, stock and switch; per-cake flavour pairings with their own surcharge and default; the piped-message settings. No two cakes are forced to match. |
| Admin cake flavour library | ☑ | `/admin/flavours`. Create, edit, retire, reorder, delete guarded by usage. |
| Admin product images | ☑ | Upload with progress, preview, required alt text, primary picture, ordering, delete (row and file). Placeholder fallback kept. |
| Admin product management (standard) | ☑ | List with search and URL-backed filters, create, edit, show/hide, feature/unfeature, delete guarded by order history. React Hook Form + Zod. Cake fields deliberately absent. |
| Admin category management | ☑ | List, create, edit, show/hide, reorder, delete. Image upload with required alt text, verified end to end against the live bucket. Deletion refused while products reference the category. |
| Admin application shell | ☑ | Sidebar, header, mobile drawer, responsive content shell; seven sections routed and lazily loaded. `DataTable` and `StatusBadge` added to the design system. **No CRUD** — every section says so and lists what it will do. |
| Admin dashboard data | ☐ | Deliberately blank. Metrics show an em dash and name their reason; the setup panel is computed from the real environment. No sample analytics anywhere — IMPLEMENTATION_PLAN §13.4. |
| Admin authorization | ☑ | `RequireAdmin` + `checkAdminAccess` verify membership of the Appwrite `admins` team. The guard is a convenience; the enforcement is the collection permissions, verified live (§7). |
| Customer account UI | ☑ | `/account`, `/account/profile`, `/account/orders`, `/account/orders/:orderId`. Profile view/edit saves to the Appwrite account **and** `customer_profiles`. |
| Order list + detail UI | ☑ | Real queries against `orders` / `order_items`. All four states (loading, error, empty, populated) implemented and asserted. |
| Order data | ☐ | `orders` is empty and every customer correctly sees the empty state. The writer is deployed and working; the checkout screens in front of it are the next phase. |
| Server-side order backend | ☑ | `functions/create-order/`, **deployed**. Prices every line from the catalogue, refuses a changed basket, reserves stock atomically, writes the order and its items in one transaction, `UB-YYYY-NNNNN` from an atomic counter, idempotent by key. Verified: 67 assertions in-process plus 10 over HTTPS against the deployed endpoint. |
| Server-side price revalidation at checkout | ☑ | `POST /checkout/quote` re-prices every line and reports what changed. The request type has no price field, so the browser cannot send one. IMPLEMENTATION_PLAN §12.2. |
| Checkout UI | ☑ | One form (name, email, phone, pickup, notes) plus processing, payment-failed and confirmation screens. All four lazily loaded, so React Hook Form leaves the main bundle. **No shipping address anywhere.** |
| Payment flow | ☑ | Stripe Checkout end to end: session → hosted page → webhook → order state → confirmation. The success redirect is never treated as proof; the confirmation heading comes from the stored `paymentStatus`. |
| Confirmation email | ☐ | The `send-order-email` Function — §9. Until it exists the confirmation page deliberately promises no email; a page that says "we've emailed you" to somebody who never receives one turns a working order into a support call. |
| Catalogue seed data | ☐ | Appwrite has 0 products and 0 categories. Until seeded, set `VITE_CATALOG_SOURCE=development` to review the pages. |
| Homepage copy from the business | ☐ | Bracketed drafts in `src/features/home/content/homeContent.ts` await real copy. |
| Real testimonials | ☐ | Demo placeholders shown with an on-page notice until real reviews exist. |
| Vitest + Testing Library | ☐ | Phase 1. |
| Playwright | ☐ | Phase 5. |
| GitHub Actions CI | ☐ | typecheck → lint → test → build on PR. |

---

## 2. Architecture decisions awaiting sign-off

Each blocks or reshapes Phase 0. Recommended option is listed first.

| Decision | Options | Chosen | Status |
|----------|---------|--------|--------|
| **Backend platform** | **Appwrite** (recommended) / Firebase | _(pending — blocks all backend work)_ | ☐ |
| Styling | **Tailwind v4** / plain CSS + tokens / CSS Modules | Plain CSS + tokens — the design system is now built on it | ◐ |
| Router | **React Router v7** / TanStack Router | _(pending)_ | ☐ |
| Client state | **Zustand** / Context + reducer | _(pending)_ | ☐ |
| Appwrite hosting *(only if Appwrite is chosen)* | **Appwrite Cloud** / self-hosted | _(pending)_ | ☐ |
| Separate dev + prod Appwrite projects | **Yes** / single project | _(pending)_ | ☐ |
| Static host | **Cloudflare Pages** / Netlify / Vercel / Appwrite Sites | _(pending)_ | ☐ |
| Transactional email | **Resend** / SendGrid / Appwrite Messaging | _(pending)_ | ☐ |
| HST itemised at checkout | Yes / **included in price** | Included in price | ☑ |
| Guest checkout allowed | **Yes** / account required | _(pending)_ | ☐ |
| Custom domain | e.g. `urjasbakehouse.com` | _(pending)_ | ☐ |

---

> **Sections 3 to 9 assume Appwrite.** If Firebase is chosen instead, follow
> `docs/FIREBASE_SETUP.md` and replace those sections with its §17 checklist — the collections,
> fields and permission model are equivalent, but the provisioning steps differ.

## 3. Appwrite project

| Item | Status | Where the value lives |
|------|--------|----------------------|
| Production project created | ☐ | Console → Settings → Project ID |
| Development project created | ☐ | Console → Settings → Project ID |
| Region selected | ☐ | Console → Settings |
| Web platform: `localhost` | ☐ | Console → Settings → Platforms |
| Web platform: preview domain | ☐ | Console → Settings → Platforms |
| Web platform: production domain | ☐ | Console → Settings → Platforms |
| Endpoint recorded in `.env.local` | ☐ | `VITE_APPWRITE_ENDPOINT` |
| Project ID recorded in `.env.local` | ☐ | `VITE_APPWRITE_PROJECT_ID` |

---

## 4. Database

| Item | Status | ID |
|------|--------|-----|
| Database created | ☑ | `bakehouse` |
| Database ID in `.env.local` | ☐ | `VITE_APPWRITE_DATABASE_ID` |

### 4.1 Collections

| Collection | Created | Attributes | Indexes | Permissions | Seeded |
|-----------|---------|------------|---------|-------------|--------|
| `categories` | ☐ | ☐ | ☐ | ☐ | ☐ (5 categories) |
| `products` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `product_images` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `cake_flavours` | ☐ | ☐ | ☐ | ☐ | ☐ (flavour library) |
| `product_variants` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `product_flavours` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `orders` | ☑ | ☑ | ☑ | ☑ (create empty, row security on) | ⊘ |
| `order_items` | ☑ | ☑ | ☑ | ☑ (create empty, row security on) | ⊘ |
| `customer_profiles` | ☐ | ☐ | ☐ | ☐ (doc security on) | ⊘ |
| `addresses` | ☐ | ☐ | ☐ | ☐ (doc security on) | ⊘ |
| `pickup_slots` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `testimonials` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `content_blocks` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `pages` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `site_settings` | ☐ | ☐ | ⊘ | ☐ | ☐ (doc `default`) |
| `contact_messages` | ☐ | ☐ | ☐ | ☐ | ⊘ |
| `counters` | ☑ | ☑ | ☑ | ☑ (no permissions at all) | ⊘ created on demand |

Verify every attribute and index shows status **available** before ticking a row.

The three ticked rows were read back column by column from the live project on
2026-09-04, along with their indexes and permissions, while building the order
backend. The rest exist and are in use but have not been audited to that depth,
so they are left unticked rather than assumed.

`order_items` gained two columns in that work — `sku` (the SKU as it read at
purchase; a cake takes its variant's) and `lineNumber` (the receipt's line order,
which is otherwise not promised to be stable) — plus the `idx_order_line` index.
Applied with `npm run appwrite:setup -- --only=order_items`.

`counters` needs no seeding: the function creates the year's row on first use, in
a way two simultaneous first orders cannot both start at 1. Setup guide §5.17.

---

## 5. Storage

One bucket, because the free plan allows one. Setup guide §7.

| Bucket | Created | Size/type limits | Permissions | ID in `.env.local` |
|--------|---------|------------------|-------------|--------------------|
| `bakehouse-media` | ☑ | ☑ 10 MB, `jpg/jpeg/png/webp/avif/svg/ico` | ☑ read Any / write admins | ☐ |
| Encryption + antivirus on | ☑ | | | |

Created by `npm run appwrite:setup`, which also **reconciles the bucket's permissions on every
run**. That matters: a bucket created by hand in the console starts with an empty permission list,
which silently blocks every public read.

It replaced the earlier empty `product-images` bucket — the plan allows one bucket, and the
neutral name is accurate now that product, content and brand files share it.

`VITE_APPWRITE_BUCKET_MEDIA` may be left blank; `bakehouse-media` is the default in
`src/lib/appwrite/config.ts`.

---

## 6. Authentication

| Item | Status | Notes |
|------|--------|-------|
| Email/Password enabled | ☑ | Verified: signup, login, logout and recovery all succeed against the live project. |
| Anonymous sessions disabled | ☐ | Guest checkout does not need them. |
| Phone auth disabled | ☐ | |
| Google OAuth | ⊘ | Deferred past v1. |
| Session length & limits reviewed | ☐ | |
| Password policy (dictionary, history, personal data) | ☐ | |
| Verification email template branded | ☐ | |
| Password reset template branded | ☐ | |
| Custom SMTP configured | ☐ | Required before launch so mail isn't from a shared sender. |
| Verification/reset redirect hosts registered as platforms | ◐ | `localhost` is registered and `createRecovery` succeeds. Each deployed host still needs adding — setup guide §8.4. |

---

## 6b. Known drift and plan limits

Confirmed by reading the live project on 2026-09-03 and 2026-09-04 — the tables, the bucket and the
endpoints — rather than from the provisioning script.

| Finding | Effect | Status |
|---------|--------|--------|
| `/preview` image transformations are blocked on the free plan | Every resized image URL returned **403 `storage_image_transformations_blocked`** — for anonymous visitors *and* for a privileged API key. The whole image pipeline built `/preview` URLs, and `AppImage` falls back to the placeholder on load failure, so the storefront would have shown placeholders forever while real photography sat in the bucket, with no visible error. Now serves `/view` and emits no `srcSet`. Set `VITE_APPWRITE_IMAGE_TRANSFORMS=true` after an upgrade. | ☑ handled |
| Optional **non-text** columns also come back `null` | `compareAtPriceCents` is a plain optional integer, and `toProduct` threw on every product without a compare-at price — which is nearly all of them. The earlier fix covered optional *strings* and defaulted columns but not this. `lib/schema/appwriteColumns` now holds one definition of all three helpers, used by the catalogue and order schemas alike. | ☑ handled |
| The same bug was present throughout `features/orders/schemas.ts` | It had never fired because nothing writes orders yet. It would have fired on the first order the `create-order` Function created with any optional column unset — on a receipt. | ☑ handled |
| `products` prose columns are VARCHAR, not TEXT | `description` is `string(5000)`, `ingredients` `string(2000)`, `allergens`/`storageInfo`/`pickupInfo` `string(1000)`. Only `servingInfo` is TEXT. Workable, and the admin form caps each field to match. | ☐ |
| `categories.description` is `string(500)`, not TEXT | The admin form caps descriptions at 500 characters to match. Harmless for a one-line description; the prose columns on `products` should still be checked before that screen is built. | ☐ |
| No column has a database default | A row written without `sortOrder` or `isActive` stores **`null`**, not `0` / `true`. Verified live: a row created with only `name` and `slug` comes back with three nulls. | ☑ handled |
| **Transactions are available on this plan** | `createTransaction` / `updateTransaction(commit)` / `deleteTransaction` all work here (ttl must be 60–3600 seconds). A staged row is invisible to a reader outside the transaction and a rolled-back one never appears. This is what lets an order and its items commit together instead of one call at a time. | ☑ used |
| Atomic column arithmetic is genuinely atomic | Fifty concurrent `incrementRowColumn` calls returned fifty distinct values and the stored value ended at exactly the fiftieth. `min`/`max` are enforced by the database, and a refused change leaves the value untouched. Order numbers and stock reservations both rest on this. | ☑ used |
| The two conflict shapes differ, and it matters | A `min`/`max` refusal is **400 `attribute_limit_exceeded`**; a unique-index violation inside a transaction is **409 `transaction_conflict`, raised at commit, not when staged**. An early draft treated every conflict as a 409, so the customer who lost a race for the last cake got a generic "something went wrong" instead of being told what sold out. Caught by the live suite. | ☑ handled |

The second one was a live bug. `toCategory` and every other row parser used zod
`.default()`, which only fills in `undefined` — so the first category created
through the Appwrite console would have crashed the storefront at the parse
boundary. Row schemas now use a `withDefault` helper that treats `null` the same
way, and the admin repository writes every column explicitly so rows it creates
never contain a null in the first place. Both halves are asserted against rows
captured from the live project.

---

## 7. Admin authorization

| Item | Status | Notes |
|------|--------|-------|
| Team `admins` created | ☑ | Team ID is `admins`, created 2026-09-03. |
| First admin member invited | ☑ | See **Current admins** below. |
| Invitation accepted | ☑ | Membership is **confirmed** (`invited` == `joined`), so `Role.team('admins')` matches it. Re-check any time with `npm run appwrite:admins`. |
| Team role applied to all admin-writable collections | ☑ | Applied by `npm run appwrite:setup`; see setup guide §6. |
| Team role applied to the media bucket | ☑ | `bakehouse-media` create/update/delete = `Team:admins`. |
| `RequireAdmin` guard implemented | ☑ | `src/features/auth/components/RequireAdmin.tsx`. Denies on a failed check rather than guessing. |
| Backend enforcement verified against a real non-admin session | ☑ | See below. |

**Current admins:** Het Kansara &lt;hetchitdev@gmail.com&gt;, role `owner`, confirmed.
List names and email addresses here only — never credentials. Regenerate this list with
`npm run appwrite:admins`.

### What was verified, and how

Signed in as an ordinary customer account against the live `urjas-bakehouse-prod` project
(2026-09-03). The account was blocked afterwards.

| Attempt | Result |
|---------|--------|
| `GET /teams` | `total: 0` — a customer is on no teams |
| `GET /teams/admins` | 404 `team_not_found` |
| `GET /teams/admins/memberships` | 404 `team_not_found` |
| Create a row in `products` | 401 `user_unauthorized` |
| Create a row in `categories` | 401 `user_unauthorized` |
| Create a row in `site_settings` | 401 `user_unauthorized` |
| Create a row in `product_variants` | 401 `user_unauthorized` |
| Create a row in `orders` | 401 `user_unauthorized` |
| Create a row in `order_items` | 401 `user_unauthorized` |
| The same writes signed out | Refused identically |

These refusals come from Appwrite with no frontend involved, which is the whole claim: a
customer who forges admin state in their own browser reaches an admin panel where nothing works.

> `GET /teams/admins` answering **404** rather than 403 is why `checkAdminAccess` uses
> `teams.list()` as its primary check — a 404 cannot be told apart from a missing team, whereas
> an empty team list is unambiguous.

---

## 8. API key

| Item | Status | Notes |
|------|--------|-------|
| `functions-server-key` created | ☐ | Scopes limited per setup guide §10. |
| Secret stored in a password manager | ☐ | Record **who** holds it, not the key. |
| Secret set as Function env var | ☐ | |
| Confirmed **absent** from repo and all `VITE_*` vars | ☐ | Non-negotiable. |
| Rotation reminder scheduled | ☐ | |

---

## 9. Appwrite Functions

| Function | Status | Needed by phase |
|----------|--------|-----------------|
| `create-order` | ☑ | **Deployed.** Runtime `node-22`, spec `s-0.5vcpu-512mb`, execute `any`. Now also creates the Stripe Checkout session, reads orders back for the confirmation screens, and issues fresh payment sessions. `STRIPE_SECRET_KEY` and `SITE_URL` are set, so `/health` reports `payments: "stripe"`. |
| `stripe-webhook` | ☑ | **Deployed and receiving real Stripe deliveries** at `https://6aa045b60006d90a4020.appwrite.network`. All four variables set; `/health` reports `ok: true`. |
| `send-order-email` | ☐ | Phase 5. Nothing sends email yet, and **the checkout copy does not claim otherwise** — it says the order is placed and where to find it. The email sentence gets added when there is an email. |
| `stripe-payment-intent` | ⊘ | **Not needed.** Stripe Checkout replaced it; there is no PaymentIntent flow and no card form on this site. |
| `admin-metrics` | ⊘ | Optional, when volume warrants. |
| `guest-order-lookup` | ⊘ | Optional. |
| Appwrite CLI configured for deploys | ☑ | CLI 27.3.0, logged in. `appwrite.config.json` at the **repository root** — the CLI cannot be run from inside a function's own directory. `appwrite push function --all --force`. |
| `VITE_APPWRITE_FUNCTION_CREATE_ORDER` set | ☑ | `create-order`, in `.env.local` and `.env.prod`. |
| `create-order` environment variables | ☑ | `APPWRITE_API_KEY` (secret) and `APPWRITE_DATABASE_ID`. `GET /health` reports `configured: true`. |
| A key scoped only to what the function needs | ☐ | It currently uses `functions-server-key`, which also carries `users.write`, `files.write` and `buckets.write`. The function needs three scopes: `tables.read`, `documents.read`, `documents.write`. The CLI cannot create a long-lived key, so this is a console job. |

---

## 10. Stripe

**Test mode is live and verified end to end.** `create-order` reports
`payments: "stripe"`; `stripe-webhook` reports `ok: true`. Exact steps and the
recorded configuration are in `docs/STRIPE_SETUP.md` §6a.

| Item | Status | Notes |
|------|--------|-------|
| Checkout integration built | ☑ | Stripe Checkout (hosted page). Session created in `create-order`; `stripe-webhook` is the only writer of payment state. |
| No Stripe credential in the browser | ☑ | Not even the publishable key. The bundle has no Stripe script and no card field. `VITE_STRIPE_PUBLISHABLE_KEY` is set in `.env.local` but read by nothing. |
| Stripe account created | ☑ | `acct_1UDStk2NNqSMIliD`, sandbox, country CA, default currency CAD. |
| Business verification | ☐ | Required before live payments; `charges_enabled` is still `false`. Test mode works regardless. |
| CAD as settlement currency | ☑ | Account default is `cad`; sessions are created in CAD and verified as such. |
| Test secret key in both Function envs | ☑ | `STRIPE_SECRET_KEY`, marked secret, on `create-order` and `stripe-webhook`. Never in the frontend. |
| `SITE_URL` on `create-order` | ◐ | Set to `http://localhost:5173`. Correct for local test-mode work, **wrong for any deployed site** — change it at deploy. |
| Webhook endpoint registered | ☑ | `we_1UDT0x2NNqSMIliDHZnUGrAD` → the `stripe-webhook` domain, enabled, exactly the six events. |
| Webhook signing secret in Function env | ☑ | `STRIPE_WEBHOOK_SECRET`, marked secret. Per endpoint: test and live differ. |
| End-to-end test, automated | ☑ | 30 assertions against live Stripe: real session, real signed `checkout.session.expired` delivery, stock reserved then released, one idempotency claim, `pending_webhooks` back to 0. |
| End-to-end test with a test card | ☐ | The paid leg needs a human to type `4242 4242 4242 4242` on Stripe's page — no API can complete a Checkout Session. SETUP §7. |
| Live keys and a live webhook endpoint at launch | ☐ | Live mode does not inherit test-mode endpoints. |

**Function variables do not reach a running function.** After adding or changing
one, `appwrite push function --all --force`. Skipping it is why `/health` can go
on reporting `pay_at_pickup` with a perfectly good key in place.

---

## 11. Environment variables

Names only. Values live in `.env.local` (developers) and the host's dashboard (deploys).

Every name below is declared in `src/vite-env.d.ts`, and `src/lib/env.ts` accepts **only** those
names — a misspelling is a compile error, not a silent `undefined`.

| Variable | Local dev | Preview | Production | Value |
|----------|-----------|---------|------------|-------|
| `VITE_APPWRITE_ENDPOINT` | ☑ | ☐ | ☐ | Region endpoint, e.g. `https://tor.cloud.appwrite.io/v1` |
| `VITE_APPWRITE_PROJECT_ID` | ☑ | ☐ | ☐ | `urjas-bakehouse-prod` |
| `VITE_APPWRITE_DATABASE_ID` | ☑ | ☐ | ☐ | `bakehouse` |
| `VITE_APPWRITE_COLLECTION_CATEGORIES` | ☑ | ☐ | ☐ | `categories` |
| `VITE_APPWRITE_COLLECTION_PRODUCTS` | ☑ | ☐ | ☐ | `products` |
| `VITE_APPWRITE_COLLECTION_PRODUCT_IMAGES` | ☑ | ☐ | ☐ | `product_images` |
| `VITE_APPWRITE_COLLECTION_CAKE_FLAVOURS` | ☑ | ☐ | ☐ | `cake_flavours` |
| `VITE_APPWRITE_COLLECTION_PRODUCT_FLAVOURS` | ☑ | ☐ | ☐ | `product_flavours` |
| `VITE_APPWRITE_COLLECTION_PRODUCT_VARIANTS` | ☑ | ☐ | ☐ | `product_variants` |
| `VITE_APPWRITE_COLLECTION_ORDERS` | ☑ | ☐ | ☐ | `orders` |
| `VITE_APPWRITE_COLLECTION_ORDER_ITEMS` | ☑ | ☐ | ☐ | `order_items` |
| `VITE_APPWRITE_COLLECTION_CUSTOMER_PROFILES` | ☑ | ☐ | ☐ | `customer_profiles` |
| `VITE_APPWRITE_COLLECTION_ADDRESSES` | ☑ | ☐ | ☐ | `addresses` |
| `VITE_APPWRITE_COLLECTION_PICKUP_SLOTS` | ☑ | ☐ | ☐ | `pickup_slots` |
| `VITE_APPWRITE_COLLECTION_TESTIMONIALS` | ☑ | ☐ | ☐ | `testimonials` |
| `VITE_APPWRITE_COLLECTION_CONTENT_BLOCKS` | ☑ | ☐ | ☐ | `content_blocks` |
| `VITE_APPWRITE_COLLECTION_PAGES` | ☑ | ☐ | ☐ | `pages` |
| `VITE_APPWRITE_COLLECTION_SITE_SETTINGS` | ☑ | ☐ | ☐ | `site_settings` |
| `VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES` | ☑ | ☐ | ☐ | `contact_messages` |
| `VITE_APPWRITE_BUCKET_MEDIA` | ☑ | ☐ | ☐ | `bakehouse-media` |
| `VITE_APPWRITE_BUCKET_PRODUCT_IMAGES` | ⊘ | ⊘ | ⊘ | **Blank** — falls back to the media bucket |
| `VITE_APPWRITE_BUCKET_CONTENT_IMAGES` | ⊘ | ⊘ | ⊘ | **Blank** — falls back to the media bucket |
| `VITE_APPWRITE_BUCKET_BRAND_ASSETS` | ⊘ | ⊘ | ⊘ | **Blank** — falls back to the media bucket |
| `VITE_APPWRITE_TEAM_ADMINS` | ☑ | ☑ | ☐ | `admins` — team created, one confirmed member (§7) |
| `VITE_APPWRITE_IMAGE_TRANSFORMS` | ☑ | ☐ | ☐ | Leave blank. `/preview` is blocked on the free plan (§6b); set to `true` only after upgrading |
| `VITE_APPWRITE_FUNCTION_CREATE_ORDER` | ⊘ | ⊘ | ⊘ | Blank until the Function is deployed (Phase 5) |
| `VITE_SITE_URL` | ⊘ | ☐ | ☐ | Blank locally — defaults to `http://localhost:5173`. Set the real origin per deploy. |
| `VITE_CURRENCY` | ☑ | ☐ | ☐ | `CAD` |
| `VITE_ENABLE_PAYMENTS` | ☑ | ☐ | ☐ | `true`. Display only — it drives one admin dashboard tile. It cannot switch payment on or off; the `create-order` Function decides that from its own variables. |
| `VITE_CATALOG_SOURCE` | ☑ | ⊘ | ⊘ | `development` locally while the catalogue is empty. **Leave blank in every deploy** — blank means "use Appwrite". |
| `VITE_STRIPE_PUBLISHABLE_KEY` | ⊘ | ⊘ | ⊘ | **Not used by any code.** Stripe Checkout is a hosted page, so the browser needs no Stripe credential at all. Harmless to leave set. |

Every collection ID above equals the default in `src/lib/appwrite/config.ts`, so each could be
left blank. They are set explicitly so the file documents the live project rather than relying on
a default matching by coincidence.

The three per-role bucket variables are **deliberately blank**. The free plan allows one bucket;
each of these falls back to `VITE_APPWRITE_BUCKET_MEDIA`. Filling them in only makes sense on a
plan where separate buckets actually exist — see setup guide §7.4.

---

## 12. Content & assets

| Item | Status | Notes |
|------|--------|-------|
| Brand palette tokens implemented | ☑ | Locked palette from `Assets/Color codes.png`; all other colours derived with `color-mix`. |
| Display + body typefaces chosen and licensed | ☐ | `--font-display` / `--font-sans` currently resolve to system fonts — no external font request. |
| Logo exported for web (SVG/PNG, favicon, OG) | ☐ | The `Logo` component already reserves the slot — pass a `brand-` file id when ready. |
| Placeholder image system | ☑ | `src/components/media/` — AppImage, ProductImage, ContentImage, PlaceholderImage; mark at `public/placeholders/bakehouse-mark.svg`. |
| Final product photography | ☐ | Not available yet. Upload to `bakehouse-media` with a `prod-` file id and store it on the product — no code change needed. |
| Product copy (names, descriptions, ingredients, allergens) | ☐ | Needed from the business. Fixtures live in `src/features/products/data/`. |
| Real pricing per product and weight tier | ☐ | **Fixture prices are illustrative**, taken from the mockup — not approved retail prices. |
| Pickup address, hours, lead time | ☐ | Needed from the business. Placeholders live in `src/lib/siteConfig.ts` and move to `site_settings`. |
| Testimonials (with permission to publish) | ☐ | Homepage currently shows clearly-labelled demo placeholders. |
| Legal pages: privacy, terms, returns | ☐ | |

---

## 13. Deployment

| Item | Status | Notes |
|------|--------|-------|
| Host account created | ☐ | |
| Repo connected, build command `npm run build`, output `dist` | ☐ | |
| SPA rewrite `/* → /index.html` | ☐ | Without this, deep links 404. |
| Environment variables set in host dashboard | ☐ | |
| Preview deploys enabled for PRs | ☐ | |
| Custom domain + DNS | ☐ | |
| HTTPS / HSTS | ☐ | |
| Security headers (CSP, nosniff, referrer policy) | ☐ | |
| Production domain added as Appwrite Web platform | ☐ | Required or all requests fail CORS. |
| Lighthouse + axe pass on key pages | ☐ | |
| Error monitoring | ☐ | Optional (Sentry). |

---

## 14. Pre-launch gate

Nothing goes live until all of these are ☑:

- [ ] No secret is present anywhere in the git history.
- [ ] `orders` / `order_items` cannot be created by a browser session (verified by attempt).
- [ ] Order totals are computed server-side and a tampered client price is rejected.
- [ ] A non-admin account cannot read another customer's order (verified by attempt).
- [x] A non-admin account cannot write to `products` (verified by attempt — §7).
- [ ] Stock cannot go negative under concurrent checkout.
- [ ] Order confirmation email delivers to a real inbox, not spam.
- [ ] Full purchase flow completed end-to-end on production with a real card (then refunded).
- [ ] Every placeholder image replaced with final artwork.
- [ ] `npm run typecheck`, `lint`, `test`, and `build` all pass on `main`.
