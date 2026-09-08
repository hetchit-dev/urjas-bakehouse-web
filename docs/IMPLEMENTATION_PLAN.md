# Urja's Bakehouse — Implementation Plan

**Status:** Planning foundation. No application code exists yet.
**Last updated:** 2026-09-02

---

## 1. Repository inspection (as-found)

The repository was inspected before writing this plan. Current contents:

```
.
├── .DS_Store
├── Assets/
│   ├── Color codes.png                  (master palette + visual style guide)
│   ├── Logo - Urja's Bakehouse.png
│   └── Website plan.png                 (15-screen UX blueprint)
└── Plans/
    └── CLAUDE.md                        (working rules, brand, constraints)
```

Findings:

| Item                | Present | Notes                                                                       |
| ------------------- | ------- | --------------------------------------------------------------------------- |
| `package.json`      | No      | Project not scaffolded yet.                                                 |
| Source folders      | No      | No `src/`, no entry point.                                                  |
| Vite configuration  | No      | To be created in Phase 0.                                                   |
| TypeScript config   | No      | To be created in Phase 0.                                                   |
| Existing CSS        | No      | No stylesheets or tokens yet.                                               |
| Routing             | No      | No router installed.                                                        |
| Assets              | Yes     | 6 brand PNGs in `Assets/` — brand/style reference only, not web-optimised.  |
| Environment files   | No      | `.env.example` created alongside this plan.                                 |
| Appwrite code       | No      | No SDK, no client, no collection definitions.                               |
| Existing components | No      | Nothing to reuse; everything is greenfield.                                 |
| Dependencies        | None    | `node_modules/` absent. Node v24.4.1, npm 11.4.2 available locally.         |
| Git                 | No      | Initialised as part of this task; remote `hetchit-dev/urjas-bakehouse-web`. |

**Consequence:** there is no existing architecture to preserve, so this document is the
authoritative architecture rather than a description of one. Every later prompt should
reuse what is defined here instead of inventing a parallel structure.

---

## 2. Product scope (derived from `Assets/Website plan.png`)

The blueprint defines 15 screens. This plan covers all of them.

| #   | Screen                                                            | Surface |
| --- | ----------------------------------------------------------------- | ------- |
| 01  | Homepage (desktop + mobile)                                       | Public  |
| 02  | Shop / Category listing with filters, sort, pagination            | Public  |
| 03  | Product detail — standard item                                    | Public  |
| 04  | Product detail — customizable cake (flavour, weight, message)     | Public  |
| 05  | Cart                                                              | Public  |
| 06  | Checkout — Information → Pickup → Payment                         | Public  |
| 07  | Payment (Stripe)                                                  | Public  |
| 08  | Order confirmed                                                   | Public  |
| 09  | Login / Signup                                                    | Auth    |
| 10  | My Orders + Order detail                                          | Account |
| 12  | Profile                                                           | Account |
| 13  | Admin dashboard (KPIs, recent orders)                             | Admin   |
| 14  | Products management                                               | Admin   |
| 15  | Edit product — Basic Info / Flavours & Weights / Images / Details | Admin   |

Business rules visible in the blueprint, treated as requirements:

- **Pickup only.** No shipping/delivery. Checkout collects a pickup date + time window,
  location is the bakehouse (Toronto, ON). "Pickup Only" badges appear site-wide.
- **Currency is CAD.** Prices display as `$42.00` with CAD as the settlement currency.
- **Two product types.** `standard` (fixed price, e.g. brownies, cheesecakes) and
  `customizable` (cakes: choose flavour, choose weight tier, optional message; price is
  derived from the selected weight, displayed as "From $48.00").
- **Categories:** Cheesecakes, Brownies, Gift Hampers, Cupcakes, Cakes.
- **Dietary filters:** Eggless, Nut Free (extensible). **Badges:** Best Seller, Eggless,
  Handmade, No Preservatives, Pickup Only.
- **Order lifecycle:** `pending_payment → confirmed → preparing → ready → completed`,
  with `cancelled` and `refunded` as terminal exits.
- **Order numbers** are human-readable: `UB-YYYY-NNNNN` (e.g. `UB-2024-00125`).
- **Admin KPIs:** total orders, new orders, preparing, ready for pickup, today's revenue,
  low-stock items.

---

## 3. Proposed frontend architecture

### 3.1 Stack

| Concern      | Choice                                                      | Rationale                                                                                                           |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Build tool   | **Vite 6** + `@vitejs/plugin-react`                         | Required by the brief; fast HMR, first-class TS.                                                                    |
| Framework    | **React 19** + TypeScript (strict)                          | Team standard; ecosystem support for everything below.                                                              |
| Routing      | **React Router v7** (declarative/data router, SPA mode)     | Nested layouts map directly onto the public/account/admin split; no SSR requirement for a pickup-only local bakery. |
| Server state | **TanStack Query v5**                                       | Mandated by the brief. Caching, invalidation, optimistic updates.                                                   |
| Client state | **Zustand** (cart + UI slices)                              | ~1 kB, no provider boilerplate, trivial `persist` middleware for the cart.                                          |
| Forms        | **react-hook-form** + **zod** (`@hookform/resolvers`)       | Checkout and admin product forms are large; zod schemas are shared with runtime validation.                         |
| Styling | **Plain CSS with custom properties** (Phase 0, shipped). Tailwind v4 proposed, awaiting sign-off. | Tokens in `src/styles/tokens.css`; components ship a colocated `.css` file. Moving to Tailwind later is additive — the tokens become the `@theme` and existing rules keep working. |
| Icons        | **lucide-react**                                            | Rounded, light-weight, matches the soft aesthetic.                                                                  |
| Backend      | **Appwrite** (Cloud) via `appwrite` web SDK                 | Mandated. See §12 and `APPWRITE_SETUP.md`.                                                                          |
| Payments     | **Stripe** (`@stripe/stripe-js`, `@stripe/react-stripe-js`) | Deferred — **do not install until explicitly requested.** See §14.                                                  |
| Testing      | **Vitest** + **Testing Library** + **Playwright**           | See §19.                                                                                                            |

Dependency discipline: nothing outside this table gets installed without being added here
first. No UI kit (MUI/Chakra/shadcn wholesale) — the brand is bespoke and a generic kit
would produce exactly the "generic SaaS appearance" the brief forbids.

### 3.2 Directory structure

```
urjas-bakehouse-web/
├── Assets/                     # source brand art (not shipped)
├── docs/
│   ├── IMPLEMENTATION_PLAN.md
│   ├── APPWRITE_SETUP.md
│   └── CONFIGURATION_STATUS.md
├── functions/                  # Appwrite Functions (deployed separately, node-22)
│   ├── create-order/
│   ├── stripe-payment-intent/
│   ├── stripe-webhook/
│   └── send-order-email/
├── public/
│   └── placeholders/           # local placeholder art (see §6.4)
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── router.tsx          # route tree, lazy boundaries
│   │   ├── providers/          # QueryProvider, AuthProvider, ToastProvider
│   │   ├── layouts/            # RootLayout, ShopLayout, CheckoutLayout,
│   │   │                       # AccountLayout, AdminLayout, AuthLayout
│   │   └── guards/             # RequireAuth, RequireAdmin, RequireCart
│   ├── components/
│   │   ├── ui/                 # Button, Input, Select, Checkbox, Radio, Textarea,
│   │   │                       # Badge, Card, Modal, Drawer, Accordion, Tabs,
│   │   │                       # Pagination, Skeleton, Toast, Spinner, Stepper
│   │   ├── layout/             # Header, MobileNav, Footer, Breadcrumbs, CartDrawer,
│   │   │                       # AnnouncementBar, SectionHeading
│   │   ├── media/              # PlaceholderImage, ProductImage, AspectRatio, Gallery
│   │   └── feedback/           # EmptyState, ErrorState, LoadingState
│   ├── features/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── auth/
│   │   ├── account/
│   │   ├── content/            # CMS-backed homepage blocks, testimonials, pages
│   │   └── admin/
│   │       ├── dashboard/ orders/ products/ categories/ customers/ content/ settings/
│   ├── lib/
│   │   ├── appwrite/           # client.ts, account.ts, db.ts, storage.ts, ids.ts, errors.ts
│   │   ├── query/              # queryClient.ts, keys.ts
│   │   ├── format/             # money.ts, date.ts, slug.ts
│   │   ├── validation/         # zod schemas shared by forms + API mappers
│   │   ├── env.ts              # parsed, validated import.meta.env
│   │   └── utils/
│   ├── styles/
│   │   ├── tokens.css          # brand palette, type scale, radii, shadows
│   │   └── global.css
│   ├── types/                  # cross-feature domain types
│   └── test/                   # setup, factories, msw handlers
├── .env.example
├── .env.local                  # gitignored, never committed
├── index.html
├── vite.config.ts
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── eslint.config.js
└── package.json
```

**Feature folder contract.** Every folder under `src/features/<name>/` has the same shape:

```
features/products/
├── api/         # thin Appwrite calls, return mapped domain types (no React)
├── hooks/       # useProducts, useProduct, useCreateProduct — TanStack Query wrappers
├── components/  # ProductCard, ProductGrid, ProductFilters, WeightSelector, ...
├── pages/       # route-level components (ShopPage, ProductDetailPage)
├── types.ts     # domain types + Appwrite document → domain mappers
└── index.ts     # public surface; cross-feature imports go through this file only
```

Rules:

- `api/` never imports React. `components/` never calls the Appwrite SDK directly.
- Cross-feature imports use `@/features/x` (the barrel), never a deep path.
- Anything used by three or more features graduates to `src/components/` or `src/lib/`.

### 3.3 Vite / TypeScript configuration

- `vite.config.ts`: React plugin, Tailwind v4 plugin, `@` → `./src` alias, `build.sourcemap: true`,
  manual chunks splitting `appwrite`, `@tanstack/react-query`, and the admin bundle.
- `tsconfig.app.json`: `strict: true`, `noUncheckedIndexedAccess: true`,
  `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `paths: { "@/*": ["./src/*"] }`.
- **`// @ts-ignore` / `any` are not acceptable fixes** (per `Plans/CLAUDE.md`). Model the type.
- `src/vite-env.d.ts` declares a typed `ImportMetaEnv` so every `VITE_*` var is checked.

---

## 4. Routing

Single route tree in `src/app/router.tsx`. Public + account routes ship in the main bundle;
the entire `/admin` subtree is a lazy chunk so customers never download it.

| Path                                                                           | Layout   | Component                                               | Access                   |
| ------------------------------------------------------------------------------ | -------- | ------------------------------------------------------- | ------------------------ |
| `/`                                                                            | Root     | `HomePage`                                              | Public                   |
| `/shop`                                                                        | Root     | `ShopPage`                                              | Public                   |
| `/shop/:category` | Root | `CategoryPage` | Public |
| `/product/:slug` | Root | `ProductDetailPage` (branches standard vs customizable) | Public |
| `/cakes` | Root | `CakesPage` — customizable cake landing | Public |
| `/cart`                                                                        | Root     | `CartPage`                                              | Public                   |
| `/checkout`                                                                    | Checkout | `CheckoutInformationStep`                               | Requires non-empty cart  |
| `/checkout/pickup`                                                             | Checkout | `CheckoutPickupStep`                                    | Requires step 1 complete |
| `/checkout/payment`                                                            | Checkout | `CheckoutPaymentStep`                                   | Requires step 2 complete |
| `/checkout/confirmation/:orderNumber`                                          | Checkout | `OrderConfirmedPage`                                    | Token/session scoped     |
| `/login`, `/signup`                                                            | Auth     | `LoginPage`, `SignupPage`                               | Guest only               |
| `/forgot-password`, `/reset-password`, `/verify-email`                         | Auth     | recovery flows                                          | Public                   |
| `/account`                                                                     | Account  | `AccountDashboardPage`                                  | Authenticated            |
| `/account/orders`                                                              | Account  | `MyOrdersPage`                                          | Authenticated            |
| `/account/orders/:orderId` | Account | `OrderDetailPage` | Authenticated, owner |
| `/account/profile`                                                             | Account  | `ProfilePage`                                           | Authenticated            |
| `/account/addresses`                                                           | Account  | `AddressesPage`                                         | Authenticated            |
| `/about`, `/contact`, `/faq`, `/ingredients`, `/returns`, `/privacy`, `/terms` | Root     | CMS pages                                               | Public                   |
| `/admin`                                                                       | Admin    | `AdminDashboardPage`                                    | Admin team               |
| `/admin/orders`, `/admin/orders/:orderId`                                      | Admin    | order queue + detail                                    | Admin team               |
| `/admin/products`, `/admin/products/new`, `/admin/products/:productId`         | Admin    | list + editor (4 tabs)                                  | Admin team               |
| `/admin/categories`, `/admin/customers`, `/admin/content`, `/admin/settings`   | Admin    | management screens                                      | Admin team               |
| `*`                                                                            | Root     | `NotFoundPage`                                          | Public                   |

Conventions:

- **Filters live in the URL**, not component state: `/shop?category=cheesecakes&dietary=eggless&sort=featured&page=2`.
  This makes listings shareable, back-button correct, and directly usable as a query key.
- `ScrollRestoration` on the root layout; focus moves to `<h1>` on navigation for a11y.
- Guards are layout-level (`RequireAuth`, `RequireAdmin`, `RequireCart`), never per-page.
- Every lazy boundary has a branded skeleton fallback, not a spinner-only screen.

---

## 5. Design system

`src/styles/tokens.css` is the single source of truth; components consume Tailwind utilities
generated from it. The palette is **locked** (from `Assets/Color codes.png`) — no colour may be
introduced that is not in this table.

| Token                | Hex       | Primary use                                     |
| -------------------- | --------- | ----------------------------------------------- |
| `--color-pink`       | `#E9788B` | Primary actions, active states, headings accent |
| `--color-pink-light` | `#F4A9B2` | Hover fills, secondary buttons                  |
| `--color-pink-wall`  | `#F8D5D5` | Section bands, chips, hero wash                 |
| `--color-cream`      | `#FFF3E7` | Page background                                 |
| `--color-wood`       | `#C98F68` | Dividers, illustration surfaces                 |
| `--color-peach`      | `#F2AA78` | Warm accent, badge fills                        |
| `--color-brown`      | `#493027` | Body text                                       |
| `--color-chocolate`  | `#70402D` | Headings, strong text                           |
| `--color-blue`       | `#4776A7` | Informational states, links in body copy        |
| `--color-gold`       | `#E7A72C` | Ratings, "Best Seller", small highlights        |
| `--color-green`      | `#78986B` | Success, in-stock, dietary tags                 |
| `--color-outline`    | `#392D2A` | Borders, outlines                               |
| `--color-white-warm` | `#FFFDF8` | Cards, surfaces                                 |

Constraints carried from the style guide: moderate saturation, flat 2D feel, soft rounded
shapes (`--radius-card: 20px`, `--radius-pill: 999px`), light shadows only, no neon, no heavy
gradients, no yellow cast, whites stay warm.

Typography: one rounded display face for headings (self-hosted, `font-display`) and a clean
readable sans for body/UI (`font-sans`), with a system fallback stack. Type scale, spacing
scale (4 px base), and elevation are all tokens — no magic numbers in components.

Accessibility: pink `#E9788B` on cream does **not** meet 4.5:1 for body text — pink is for
fills and large display text; body copy uses `--color-brown`/`--color-chocolate`. All
interactive elements get a visible focus ring in `--color-blue`.

---

## 6. Components

### 6.1 Primitives (`components/ui/`)

**Built:** `Button` (primary/secondary/outline/ghost/danger × sm/md/lg, loading, icons,
full-width), `buttonClassName` (so a `<Link>` can look like a button while staying an anchor),
`IconButton` (accessible `label` required), `Badge` (7 tones × solid/soft), `Card` +
`CardHeader`/`CardFooter`, `Divider` (incl. labelled), `FormLabel`, `FormField` (centralises
id generation, `aria-describedby`, `aria-invalid`), `Input`, `Textarea` (with live character
count for the cake message), `Select` (native), `Checkbox` (incl. indeterminate), `Radio` +
`RadioGroup` (fieldset/legend), `Skeleton` + `SkeletonGroup`.

Also built: `Container`, `Section`, `SectionHeading` (layout) and `EmptyState`, `ErrorState`,
`LoadingBoundary`, `NotFound` (feedback).

**Still to build, per feature:** `Modal`, `Drawer`, `Accordion`, `Tabs`, `Pagination`,
`Breadcrumbs`, `Toast`, `Stepper` (checkout), `Table` (admin), `StatusPill`, `QuantityStepper`,
`OptionPill` (flavour/weight selectors).

All primitives are controlled, accept a `ref`, spread `...rest` onto the DOM node, and expose
no colour props — variants only. A development-only gallery of the whole set renders at
`/dev/design-system`; it is excluded from production builds.

### 6.2 Layout (`components/layout/`)

**Built:** `Container`, `Section`, `SectionHeading`, `Logo`, `Header`, `MobileNav`, `Footer`.

- `Header` — sticky at every width, translucent with a backdrop blur over cream. Brand lockup,
  primary navigation (Home / Shop / Cakes / About Us / Contact) and the search, account and
  cart actions. Navigation collapses into a drawer below 900px. The cart count is part of the
  link's accessible name ("Cart, 2 items") rather than a bare number beside it.
- `MobileNav` — the drawer, implementing the dialog pattern by hand: focus moves in on open and
  returns to the trigger on close, Tab is trapped, Escape dismisses, body scroll is locked
  (with scrollbar-width compensation so the page does not jump), and a route change closes it.
  It is only mounted while open, so its links are never in the tab order behind a closed menu.
- `Footer` — five regions: brand (with pickup location, hours and contact email), Shop,
  Information, Help and Follow. Business details come from `siteConfig` as visible bracketed
  placeholders until `site_settings` exists.
- Navigation structure lives in `src/app/navigation.ts` so header, drawer and footer cannot
  drift apart.

**Still to build:** `AnnouncementBar`, `Breadcrumbs`, `CartDrawer`.

### 6.3 Feature components

**Built:**
- **Home:** `Hero` (split desktop / stacked mobile, decorative `HeroDecor` sprinkles,
  scalloped edge and headline underline — all CSS and inline SVG, all `aria-hidden`),
  `ShopByCategory`, `BestSellers`.
- **Categories:** `CategoryCard` — one link per tile, image decorative inside it so the
  category name is not announced twice.
- **Products:** `ProductCard`, `ProductGrid` (with matching skeletons and an empty state),
  `PriceDisplay` (handles "From", compare-at, and composes a single `aria-label` so a
  struck-through price is never read as the current one).

**Data layer.** Both features read through an async repository interface
(`productRepository`, `categoryRepository`). Every method returns a Promise and a **domain
type**, never an Appwrite row, so the source is swappable without touching a component. Two
implementations exist: `appwriteProductRepository` and a fixture-backed static one, chosen at
module load by `lib/catalogSource.ts`.

**Which source is used.** Appwrite whenever it is configured; the fixtures otherwise. A
configured-but-empty project therefore shows an *empty shop* rather than quietly substituting
invented products — an empty catalogue is a true statement, fake products presented as real are
not. `VITE_CATALOG_SOURCE=development` overrides this so the pages can be reviewed before the
catalogue is seeded, and every catalogue surface then renders `DevelopmentDataNotice`. Both
implementations are dynamically imported, so the fixtures are not merely unused in a production
build — their chunk is never fetched.

**Still to build:** `ProductInfoAccordions`, `FlavourSelector`, `WeightPriceSelector`,
`CakeMessageField`, cart/checkout/account/admin components.

### 6.4 Images and placeholders (per `Plans/CLAUDE.md`)

Final photography does not exist. **No stock images, no downloads, no external URLs.**
Everything lives in `src/components/media/` and is built so that replacing placeholders with
real photography is a *data* change, never a markup or layout change.

- `AppImage` — the primitive the others are built on. The wrapper owns the `aspect-ratio`, so
  a slot is the correct size before the file arrives or if it never does; the `<img>` fills it
  absolutely. Lazy by default, `priority` opts a hero into `loading="eager"` plus
  `fetchpriority="high"`. Supports `object-fit` and `object-position`. A missing or failed
  `src` falls back to the placeholder at identical dimensions.
- `ProductImage` — takes an Appwrite `fileId` from `product.imageFileIds` and resolves a
  responsive WebP `srcSet`. Defaults to a square slot.
- `ContentImage` — the same for CMS and marketing imagery, reading the content or brand
  bucket. Defaults to a wide slot.
- `PlaceholderImage` — the branded stand-in: a plain cupcake mark
  (`public/placeholders/bakehouse-mark.svg`) over a tinted ground with an "Image coming soon"
  caption. Deliberately not artwork.
- `lib/appwrite/imageUrl.ts` — a pure URL builder for Appwrite's preview endpoint. It performs
  no request and needs no configured client, and returns `null` when Appwrite is unconfigured,
  which is what makes the placeholder fallback work in an empty project.

**Alt text is a required prop everywhere**, including on the placeholder: the stand-in carries
the description of the image that will replace it, so a screen reader hears "Kunafa Pistachio
Cheesecake" rather than "image coming soon" repeated down the page. Decorative art passes
`alt=""`, which also sets `aria-hidden`.

Aspect ratios are named (`square`, `portrait`, `landscape`, `wide`, `ultrawide`) rather than
free numbers, so every product card on the site is the same shape and a ratio can be changed
in one place.

`Assets/*.png` are 1.7–2.3 MB source files. They are **not** shipped as-is; web-optimised
derivatives go in an Appwrite bucket once the real artwork exists.

## 7. State management

Four distinct kinds of state, each with one owner:

| Kind         | Owner                                                                | Examples                                                          |
| ------------ | -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Server state | TanStack Query                                                       | products, categories, orders, profile, CMS content, admin metrics |
| Cart state   | Zustand + `persist` (localStorage)                                   | line items, selected options, quantities                          |
| Session/auth | `AuthProvider` backed by a TanStack Query `['auth','session']` query | current user, admin flag                                          |
| UI state     | Local `useState` / small Zustand UI slice                            | drawers, modals, filter panel open                                |
| URL state    | React Router `useSearchParams`                                       | shop filters, sort, pagination, admin table filters               |

Never duplicate server data into Zustand. The cart stores identifiers and a **price snapshot
for display only**; authoritative pricing is recomputed server-side at order creation (§11).

---

## 8. TanStack Query strategy

**Client defaults** (`lib/query/queryClient.ts`):

```
staleTime: 60_000            // sane default; per-query overrides below
gcTime: 5 * 60_000
retry: (failureCount, err) => !isAppwriteClientError(err) && failureCount < 2
refetchOnWindowFocus: false  // true only for admin order queue
throwOnError: false          // components render ErrorState; boundaries catch the rest
```

**Key factory** (`lib/query/keys.ts`) — every key comes from here, no inline arrays:

```ts
export const qk = {
  products: {
    all: ["products"] as const,
    list: (f: ProductFilters) => ["products", "list", f] as const,
    detail: (slug: string) => ["products", "detail", slug] as const,
    variants: (id: string) => ["products", id, "variants"] as const,
  },
  categories: { all: ["categories"] as const },
  cart: {
    pricing: (lines: CartLineKey[]) => ["cart", "pricing", lines] as const,
  },
  orders: {
    mine: (p: Paging) => ["orders", "mine", p] as const,
    detail: (n: string) => ["orders", "detail", n] as const,
    admin: (f: AdminOrderFilters) => ["orders", "admin", f] as const,
  },
  auth: {
    session: ["auth", "session"] as const,
    profile: ["auth", "profile"] as const,
  },
  content: {
    block: (k: string) => ["content", "block", k] as const,
    page: (s: string) => ["content", "page", s] as const,
  },
  admin: { metrics: (d: string) => ["admin", "metrics", d] as const },
};
```

**Freshness tiers:**

| Data                                  | staleTime                                                                           | Notes                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Categories, site settings, CMS blocks | 30 min                                                                              | Rarely changes; prefetched on app boot.                                |
| Product lists / details               | 5 min                                                                               | `placeholderData: keepPreviousData` for pagination and filter changes. |
| Stock / availability                  | 30 s                                                                                | Re-validated on the product page and again at order creation.          |
| Cart pricing (server recompute)       | 0                                                                                   | Always fresh before payment.                                           |
| Customer orders                       | 1 min                                                                               |                                                                        |
| Admin order queue + KPIs              | 15 s, `refetchOnWindowFocus: true`, `refetchInterval: 60s` while the tab is visible | Kitchen-facing screen.                                                 |

**Mutations:** every mutation lives in `features/*/hooks/use*Mutation.ts` and declares its own
invalidations. Optimistic updates are used only where rollback is safe — cart quantity, admin
order status toggles, product active toggles. Order creation and payment are **never**
optimistic. Mutation errors surface as a `Toast` plus inline field errors mapped from zod.

**Prefetching:** `ProductCard` prefetches `products.detail` on hover/focus; the shop page
prefetches page N+1 when the user reaches the last row; the root loader warms categories and
site settings.

**SSR/hydration:** not applicable (SPA). If SEO later demands it, the query layer is already
serialisable and can move to a prerender/SSG step without touching feature code.

### 8.1 What the catalogue phase actually built

The plan above still describes the destination. Two deliberate divergences were made when the
shop was implemented, both recorded here so the code and the plan do not disagree:

**Keys live beside their feature, not in one `lib/query/keys.ts`.** `productKeys` sits in
`features/products/api/queries.ts` and `categoryKeys` in the categories feature. A central key
file becomes a second place to edit for every feature change; keeping the factory next to the
hooks that use it means one file moves when a feature does. The `qk` shape above is otherwise
unchanged.

**The catalogue is one query, not a query per filter combination.** `products.list(filters)`
would create a cache entry — and a request — for every combination of category, sort and filter.
Instead `useCatalog` fetches every active product once under `["products","catalog"]`, and the
listing derives its view with pure functions in `catalog/catalogQuery.ts`. For a catalogue of
this size that is strictly better: filtering is instant with no network round trip, `/shop` and
`/shop/:category` share a single cache entry, and the homepage's Best Sellers and What's Baking
rails are `select` slices of the same entry rather than two more requests. `keepPreviousData`
and pagination become relevant only once the catalogue is large enough to page, at which point
the change is confined to `queries.ts` and the repository.

**Freshness.** Catalogue queries use the 5-minute default with `refetchOnWindowFocus: false`.
The stock/availability tier above (30 s) is not yet implemented — it belongs with the cart
phase, where a stale stock count would actually cost something.

---

## 9. Authentication

Appwrite Account API, email + password, cookie-based sessions (`account.createEmailPasswordSession`).

- `AuthProvider` runs a `['auth','session']` query calling `account.get()` once at boot; every
  consumer reads from that cache, so there is exactly one identity source.
- Public surfaces render for guests. `RequireAuth` redirects to `/login?redirect=<path>`.
- **Guest checkout is supported** — the blueprint's checkout collects contact details directly
  and does not require an account. Signed-in users get their details prefilled and the order
  linked to their `userId`.
- Flows implemented: signup (+ email verification), login, logout, password recovery
  (`createRecovery` / `updateRecovery`), email verification (`createVerification` / `updateVerification`).
- Session errors (401) clear the auth cache and any account-scoped queries.
- **Admin authorization** is a _server-side_ fact, never a client claim: membership of the
  Appwrite **`admins` team**. `checkAdminAccess` reads it from `teams.list()` and narrows it with
  the membership's `confirm` flag; `RequireAdmin` gates the `/admin` subtree on the result. Every
  collection and the media bucket deny writes to non-members regardless of what the UI allows.
  The UI check is convenience; the database is the enforcement point. See §9.4.
- OAuth (Google) is a later, additive option; the provider abstraction leaves room for it.

---

### 9.1 What was built

`features/auth/` — `types.ts`, `schemas.ts`, `authContext.ts`, `AuthProvider.tsx`,
`api/authRepository.ts`, `hooks/useAuth.ts`, `components/RequireAuth.tsx`, four pages.

- **Session as a query.** `['auth','session']` calls `account.get()` once on boot. Appwrite owns
  the session cookie, so restoration is that one call. `retry: false` — a 401 means "signed
  out", which is a normal answer, not a failure to retry.
- **`AuthProvider` is the only place the query is configured**; `useAuth` throws outside it
  rather than returning a signed-out default, because a default hides the wiring mistake as
  "nobody is ever signed in" and the site keeps working.
- **`RequireAuth` wraps the `/account` layout route**, not each page, so a route added under
  `/account` is guarded by construction. It renders the loading state while the session is
  unknown — redirecting during that moment would bounce every signed-in customer to the login
  page on every refresh. It passes the attempted location in router state so signing in returns
  the customer where they were asked to sign in from.
- **Signup creates the profile row.** `account.create` does not open a session, so signup
  creates the account, signs in, then writes `customer_profiles` with explicit owner
  permissions — that table has row security on, so a row without them is invisible to its owner.
  Profile failure is swallowed: the account exists and the session is live, so reporting failure
  would send the customer back to a form that now says "email already exists". `ensureProfile`
  is idempotent and runs on every session restore, healing the gap on the next visit.
- **`lastName` is optional** in `customer_profiles` and `orders`. The signup form asks for one
  name because that is what a person has; `splitName` divides it at the last space, and a
  mononym gets no last name rather than being forced to invent a surname.
- **Errors are translated by Appwrite error *type*, not HTTP status** (`toFriendlyMessage`).
  Wrong password and unknown email deliberately produce the **same** message — distinguishing
  them turns the login form into a way to discover which addresses have accounts. Forgot-password
  reports success either way for the same reason, with rate limiting as the one exception, since
  that is about this browser rather than the address.
- **`RequireAuth` answers "is anyone signed in" and nothing more.** Admin access is a separate
  question, answered by `RequireAdmin` — see §9.4.

### 9.2 The cart across sign-in

Signing in does not clear, merge or reload the cart. It lives in `localStorage` under its own
key with no user id in it, so a cart built anonymously survives — which is the point, since
signing in is usually something someone does *because* they are about to check out. Signing out
leaves it alone too: the items are still what the person wants, and guest checkout is supported.

The trade-off is a shared device, where the next person sees the previous cart. For a pickup
bakery that is the better failure than silently discarding an order someone spent time building.
If that changes, the fix is to key the cart by user id and merge on sign-in — a change confined
to `features/cart/store.ts`.

`logout()` invalidates only `['auth', …]`. `queryClient.clear()` would take the catalogue with
it and re-fetch every product for no reason.

---

### 9.3 Customer account UI

`/account`, `/account/profile`, `/account/orders`, `/account/orders/:orderId`, all behind
`RequireAuth`.

**No order fixtures exist, deliberately.** The catalogue has development fixtures because a shop
with no products cannot be designed. Orders are different: an invented order is a record of a
purchase that never happened, and the list of things somebody has bought is the one screen they
must be able to trust completely. So `orderRepository` has a single implementation, it always
queries Appwrite, and today it returns nothing — because nothing writes to `orders` until the
checkout screens land (§12) — the Function that writes them is built. The empty state a
customer sees is therefore a **true**
statement about their account, and it stays true for every new customer afterwards.

The four states are implemented in `OrdersView`, which is presentational — it takes a query's
result rather than running one — so each state can be rendered and asserted directly. A page
that owns both the fetch and the branching is a page whose empty and error states are only ever
seen by accident. Both `/account` and `/account/orders` render it, so there is one
implementation of "you have no orders".

**Permissions do the filtering.** `orders` has row security on and no table-level read for
customers; each row carries read permission for its owner, written at creation. The `userId`
clause narrows an already-safe result rather than creating the safety. "No such order" and "not
your order" are the same answer for the same reason — telling them apart would turn the URL into
a way to discover which order ids exist.

**Order items are snapshots.** `productName`, `unitPriceCents` and the chosen options are copied
onto the order at purchase and never re-read from the catalogue: a price change or a renamed
product must not rewrite what somebody already bought.

**Profile editing** writes the name to two places — `account.updateName` (Appwrite's account is
the source of truth for identity, and what appears in emails it sends) and the profile row (what
an order slip and the admin screens read). Email is shown but not editable: changing it requires
the current password and resets verification, so it belongs in its own flow rather than hidden
inside a form that also saves a phone number.

The form has no synced state. Pressing Edit snapshots the saved values into a draft, and the
displayed values are the draft when there is one and the saved values otherwise — so a refetch
landing mid-edit cannot overwrite what somebody is typing.

### 9.4 Administrator authorization

**The rule: no customer becomes an administrator by changing anything in their own browser.**
The only way to become one is for somebody with access to the Appwrite console to add them to
the `admins` team. Everything below follows from that.

#### Where the boundary is

| Layer | What it does | Can a visitor defeat it? |
| --- | --- | --- |
| Appwrite collection + bucket permissions | Refuse every create/update/delete from outside `Team:admins` | **No.** Evaluated server-side per request |
| `RequireAdmin` | Keeps the `/admin` subtree from rendering | Yes — it runs in their browser |
| The Admin link in the header | Points staff at the panel | Yes — the URL is typeable anyway |

Only the first row is a security control. The other two exist so that customers are not shown a
door they cannot open, and staff are not shown buttons that fail. Someone who patches the bundle
past `RequireAdmin` reaches a panel in which no product saves, no order updates and no upload
succeeds. **Verified against the live project** — a signed-in non-admin is refused with 401
`user_unauthorized` on `products`, `categories`, `site_settings`, `product_variants`, `orders`
and `order_items`; see CONFIGURATION_STATUS §7 for the full table.

#### Teams, not a flag and not a label

There is no `isAdmin` column, and adding one would be a mistake: a field the client can read is
a suggestion, and a field the client can write is a vulnerability.

Appwrite user **labels** would also be unforgeable — only an API key can set them — and would
arrive free with `account.get()`, costing one fewer request. They are still not used, because
the table permissions are written in terms of `Role.team('admins')`. A label would be a second
source of truth that could drift from the thing actually doing the enforcing; the check reads
the same fact the database checks.

#### `confirm`, and why the check makes two calls

`teams.list()` returns the caller's own teams: a customer gets an empty list rather than an
error, so a negative answer is cheap and unambiguous. (`teams.get('admins')` was rejected as the
primary check — a non-member gets **404**, which cannot be told apart from a missing team.)

A positive answer is then narrowed by the membership row's `confirm` flag. An emailed invitation
that was never accepted still produces a membership, but `Role.team('admins')` matches confirmed
ones only — so the team list alone would show somebody an admin panel in which every save
returned 403. A guard that disagrees with the enforcement is worse than no guard.

If the membership call fails — a member's ability to list memberships depends on their team role
— the team-list answer stands. That is not a way in: the refinement can only turn a positive into
a negative, and the case it catches is one the database rejects regardless.

#### Three states, not two

"Not an admin", "we don't know yet" and "we couldn't find out" are different answers, and
collapsing them into a boolean is how guards end up granting access during a network failure.

- **Pending** → a loading state. Nothing is decided, and the Admin link stays hidden so it cannot
  flash in and out.
- **Failed** → access is **denied**, shown as a retryable error rather than as the refusal screen,
  so a real admin on a flaky connection is not told they lack access they have.
- **Not an admin** → the unauthorized screen, which names the signed-in account, because the
  commonest cause is being signed in as the wrong person.

Signed-out is settled before authorization is asked about at all: "sign in" is a better answer
than "you are not an admin" for somebody with no session, and it returns them to `/admin` after.

#### Cost and revocation

The check runs for signed-in visitors only — a signed-out one never issues it — and is one small
request cached for five minutes and shared by every component that asks. Removing a membership
therefore takes up to five minutes to disappear from the navigation. That delay is cosmetic:
Appwrite refuses the writes from the moment the membership is deleted.

`npm run appwrite:admins` prints the team's members and whether each membership is confirmed. It
is deliberately read-only — granting admin access belongs in the console, where it is logged, not
in a command whose arguments are easy to mistype. Exact steps: APPWRITE_SETUP.md §9.

---

## 10. Cart architecture

**Built.** `features/cart/` — `types.ts`, `schema.ts`, `store.ts`, `hooks/useCart.ts`,
`components/`, `pages/CartPage.tsx`.

### 10.1 Line model

```ts
interface CartLine {
  id: string           // derived from productId + variant + flavour + message
  productId: string
  slug: string
  name: string         // denormalised for display
  type: 'standard' | 'cake'
  quantity: number
  unitPriceCents: number   // DISPLAY ONLY — see 10.4
  currency: string
  imageFileId?: string
  imageAlt: string
  options: { variantId?; weightGrams?; flavourId?; flavourName?; message? }
  addedAt: string
}
```

- **All money is integer cents** (`4200` = `$42.00`), formatted once by `lib/format/money.ts`
  via `Intl.NumberFormat('en-CA', { currency: 'CAD' })`. No floats anywhere in the domain.
- **Identity includes configuration.** `buildLineId` composes product, variant, flavour and
  message. Two cakes differing in any of those are separate lines; identical configurations
  merge and increment. Merging them would send the kitchen an order it cannot fulfil.
  The message is compared verbatim apart from whitespace — "Happy Birthday" and "happy
  birthday" get piped differently, so they are not the same line.

### 10.2 Store, and why not Zustand

The earlier draft of this plan specified Zustand with its `persist` middleware. The
implementation uses a module-scoped store read through `useSyncExternalStore` instead, and
adds no dependency. Three reasons:

1. The scope is one slice of state with six operations. That is a `Set` of listeners and a
   snapshot getter — `useSyncExternalStore` is the API React added for exactly this, and it is
   tear-free under concurrent rendering in a way an effect-based subscription is not.
2. `Plans/CLAUDE.md` forbids unnecessary dependencies.
3. The persistence a library would give is the weaker half of what is needed. `zod` is already
   a dependency and **validates** the restored cart against a schema; `persist` rehydrates
   whatever JSON it finds. Validating is the part that matters, because localStorage survives
   deploys and is user-editable.

### 10.3 Persistence

- `localStorage` under `urjas-bakehouse:cart`, `{ version, lines }`.
- Read through `persistedCartSchema`. Anything that fails — absent, not JSON, an older shape,
  a fractional price, a zero quantity — yields an **empty cart**, never a partial render.
- A stored cart whose version differs is **discarded, not migrated**. For a cart that is the
  right trade: the data costs the customer seconds to rebuild, and a migration bug would
  corrupt an order. Order history, where the data is irreplaceable, gets migrations instead.
- Writes are wrapped: storage can be full or blocked in private mode. Losing persistence must
  not break the page.
- Hydration runs in an effect from `RootLayout`, not at module load, so the first render
  matches a server render and importing the store has no side effect.
- The `storage` event keeps other tabs in step.

### 10.4 Prices in the cart are not prices

`unitPriceCents` exists so the cart can show a subtotal without a round trip. **It is not what
anything will be charged.** It comes from `localStorage`, which the customer controls
completely — editing it to `1` is a few seconds' work in devtools. The same applies to `name`,
`flavourName` and the image: they are denormalised copies for rendering.

Checkout therefore **re-prices every line server-side** in the `create-order` Function (§12),
from the catalogue, and computes the order total from that. The client sends product ids,
variant ids, flavour ids and quantities; the server decides what they cost. A cart that
disagrees with the catalogue is not an error to reconcile client-side — it is simply ignored.

The UI never labels the figure "Total", only "Subtotal", so a number that grows at checkout
was never presented as final.

**Revalidation:** on cart mount and again before payment, a `cart.pricing` query re-reads
products and variants and reports removed, deactivated, out-of-stock or repriced lines, so the
customer sees an explicit diff before paying. Not yet built — it belongs with checkout.

### 10.5 UI

- Header cart is a **button**, not a link: it opens `CartDrawer`, which links through to
  `/cart`. Adding something should not throw the customer out of the page they were browsing.
- `CartLineItem` and `CartSummary` are shared by the drawer and the page, so the two views
  cannot disagree about what a line says or what the subtotal is.
- `Drawer` (`components/layout/Drawer.tsx`) owns the dialog behaviour — focus trap, Escape,
  scroll lock, focus return — and is shared with `MobileNav`, which was refactored onto it.
  Two hand-rolled focus traps is two chances to get one subtly wrong.
- Cross-device sync is out of scope for v1; the model is server-recomputable, so a `carts`
  table can be added later without changing the UI.

---

## 11. Product architecture

Two product types share one `products` record and differ in how price and options resolve.

**Standard** (`type: 'standard'`): fixed `basePriceCents`, single `stock` counter,
quantity selector, Add to Cart / Buy Now.

**Customizable** (`type: 'customizable'`, cakes):

- `product_flavours` — one row per available flavour (Chocolate Truffle, Vanilla, Red Velvet,
  Butterscotch), each with an optional `priceDeltaCents`, `isActive`, `sortOrder`.
- `product_variants` — one row per weight tier (500 g, 1 kg, 1.5 kg, 2 kg, 2.5 kg, 3 kg,
  3.5 kg, 4 kg) with `priceCents`, `sku`, `stock`, `isActive`, `sortOrder`.
- Display price is `min(active variant price)` rendered as "From $48.00".
- Line price = `variant.priceCents + (flavour.priceDeltaCents ?? 0)`, then `× quantity`.
- Optional message, max 100 characters, validated client- and server-side.

**Price resolution on the storefront** is `calculateCakeLinePriceCents` in
`features/products/schemas.ts` — one function, used by the product page and the cart, so what
a customer is shown on a detail page and in the drawer cannot disagree.

**The server has its own**, in `functions/create-order/src/pricing.js`. That is a second
implementation, deliberately: the Function deploys separately as plain Node ESM and cannot
import a TypeScript module through a Vite path alias, and building a shared package to avoid
it would be a build step and a version to keep in step for about twenty lines of arithmetic.

They are not kept in agreement by discipline, and they do not need to be. The storefront's
copy is **display only** — its inputs come from `localStorage`, which the customer controls.
The server's is the only one that decides money. If they ever diverge, the customer sees a
price that changes at checkout, which is a visible bug; the alternative failure — a shared
module that lets a client number reach an order — is the one that cannot be allowed. The
two rules that must match (`variant.priceCents + flavourDelta`, clamped at zero) are stated
in both files with a pointer to the other.

Listing concerns: filtering by category, price range, and dietary flags; sorting by featured /
price asc / price desc / newest; server-side pagination via Appwrite `Query.limit`/`offset`
(cursor pagination if catalogues grow). Filters map 1:1 to URL params and to the query key.

Product detail also renders: badges, quantity stepper, the four info accordions
(Ingredients, Allergens, Storage Info, Pickup), and related products from the same category.

---

## 12. Checkout architecture

Three steps plus a confirmation screen, each a real route so refresh and back behave.

1. **Information** — first name, last name, email, phone, marketing opt-in. Prefilled for
   signed-in users. Validated with zod; persisted to `sessionStorage` under `ub.checkout.v1`.
2. **Pickup** — date + time-window picker sourced from the `pickup_slots` collection
   (capacity-aware; full slots are disabled). Pickup location and fee come from `site_settings`.
3. **Payment** — Stripe Checkout, or paying at the counter when no Stripe key is
   configured. **The server decides which**, from its own configuration; there is no
   build-time flag the browser could disagree with.
4. **Confirmation** — order number, pickup details, what state the payment is actually in.

**Built, as one page rather than three.** Six fields do not need a wizard, and a
single form with three fieldsets is fewer routes, fewer partial states and less to
keep in step. The three screens *after* the form are separate routes, because they
are genuinely different places: `/checkout/processing`, `/checkout/payment-failed`
and `/checkout/confirmation`.

All four are lazily loaded. They are the only part of the storefront that needs
React Hook Form, and carrying it on every page load costs about 28 kB for a library
most visitors never reach.

### 12.1 The order backend (built)

`functions/create-order/` — an Appwrite Function on `node-22`, plain ESM, no dependency but
`node-appwrite`, deployed and live. Two routes over one pricing engine:

| Route | Does |
| --- | --- |
| `POST /checkout/quote` | Prices a basket. Reads the catalogue, writes nothing. |
| `POST /checkout/order` | Prices a basket and creates a pending order. |
| `GET /health` | Whether it is configured. Never returns a secret. |

Two routes rather than one because the customer has to see a total before committing to
it, and the number they are shown must be the number they are charged. They are not two
calculations kept in step — `/checkout/quote` is `/checkout/order` with the writes left
out, over the same `priceBasket`.

`/checkout/quote` is also the seam Stripe attaches to. A PaymentIntent needs a
server-decided amount before a card field appears; that amount is `totals.totalCents`, and
both responses carry a `payment` block whose `provider` and `clientSecret` are `null`
because none is connected. Nothing about Stripe is implemented (§14).

### 12.2 Why the client cannot set a price

Not because it is checked. Because there is nowhere to put one.

- `orders` and `order_items` grant **create permission to no role at all** — not `Any`, not
  `Users`, not `Team:admins`. A browser session, however authenticated, cannot write an
  order. Only the function's server API key can, and that key exists solely in the
  function's environment.
- The request type has no price field. `buildQuoteLines` (`features/checkout/cartRequest.ts`)
  reduces a `CartLine` to `{ lineId, productId, quantity, variantId?, flavourId?, message? }`
  and drops the name, the price, the currency and the image on the floor. That is a
  subtraction, not a validation: no future edit can accidentally start sending a price,
  because `CheckoutLineRequest` has no member to hold one.
- A price *in* the body is ignored rather than rejected, which is the stronger property —
  a stale cached bundle still checks out correctly, and there is no code path in which a
  client number reaches an order.

### 12.3 What the server decides

Per line: the product, whether it is active, the variant (and that it belongs to *that*
product), the flavour link and its per-pairing surcharge, whether a message is allowed and
how long it may be, the unit price, the line total, and the SKU — a cake's from its
variant, so the kitchen slip names the weight that sold.

Per order: the subtotal, the pickup fee (once, not per line), tax from `site_settings`
`taxRateBps`, the total, the currency, the item count, the order number, the status, the
payment status, and the pickup window when a slot was chosen.

### 12.4 A changed basket does not become a smaller order

Prices are re-read at checkout, so a basket can disagree with the catalogue: sold out,
deactivated, a weight retired, a message longer than the cake now allows. Each of those
comes back as a `rejected` line with a reason and a sentence naming the item.

`/checkout/quote` returns them alongside the priced lines so the customer sees a diff.
`/checkout/order` **refuses the whole order**. Deciding on somebody's behalf that they
still want the other four things is not the server's call, and an order that silently
dropped a line is a complaint at the pickup counter.

Two lines drawing on the same shelf — the same 1 kg cake with two different messages — are
summed before the stock comparison. Checking each line alone would let a basket of five
ones pass a stock of one.

### 12.5 Correctness under concurrency

Three database-level guarantees, each verified against `urjas-bakehouse-prod`:

- **Order numbers.** `counters/order_number_<year>` incremented with `incrementRowColumn`,
  which is atomic in the database. Fifty concurrent increments returned fifty distinct
  values. Backed by the unique index on `orders.orderNumber` and a bounded retry. The
  sequence has gaps — a number is claimed before the write and not returned if it fails.
  A gap is a curiosity; a duplicate would be a wrong receipt.
- **Stock.** `decrementRowColumn` with `min: 0` is an atomic floor, so oversell is refused
  by the database rather than prevented by a check. A two-way race for the last two cakes
  produced exactly one order and a stock of zero.
- **Atomicity.** The `orders` row, every `order_items` row, every stock decrement and the
  slot booking are staged in one Appwrite transaction and committed together. There is no
  state in which an order exists with three of its five items.

A guard can refuse at stage time *or* at commit, and the two are indistinguishable from
the error. So a commit-time refusal is recovered by re-pricing the basket, which turns
"something conflicted" into "the 1 kg Kunafa sold out".

### 12.6 Idempotency

The browser generates one `idempotencyKey` per checkout attempt and reuses it for every
retry of that attempt — a double-tapped button, a request whose reply was lost, a refresh
mid-submit. It is checked before any work is done (so a retry burns no order number and
re-runs no catalogue reads) and again on a commit conflict, backed by a unique index.

The key is a **capability**, not just an identifier: whoever presents it is handed the
order it created. So the requester must match — the same account for a signed-in customer,
the same email for a guest. Without that, guessing a key would return somebody's name,
phone number and what they bought.

### 12.7 Identity

A signed-in customer's browser mints a JWT (`account.createJWT()`, fifteen minutes) and
sends it as `x-ub-session-jwt`. The function verifies it with Appwrite and believes only
the answer, then writes `Permission.read(Role.user(id))` on the order and its items —
read and nothing else, because an order is a record of a commitment and letting the person
who made it edit or delete it afterwards is not a feature.

`x-appwrite-user-id` is deliberately not read. The guarantee behind it depends on how the
execution was triggered, and being wrong means filing one customer's order under another
account.

No token is a guest order, which is a normal way to buy a cake here. An *invalid* token is
a 401 rather than a silent downgrade to guest, so a signed-in customer never loses an order
out of their account; the client mints a fresh token and retries once, and only for that.

### 12.8 The browser's side

| File | What it is |
| --- | --- |
| `features/checkout/types.ts` | The wire format, and `CheckoutFailure` with `fields` and `lines` |
| `features/checkout/schemas.ts` | zod parsing of the responses — against version skew, not against our own server |
| `features/checkout/cartRequest.ts` | `buildQuoteLines`, the gate; `newIdempotencyKey` |
| `features/checkout/formSchema.ts` | The form's rules, built from the quote's lead time and slots |
| `features/checkout/orderParams.ts` | Reading `?order=…&t=…`, and what "settled" means |
| `features/checkout/api/checkoutClient.ts` | `requestCheckoutQuote`, `placeOrder`, `lookupOrder`, `requestPaymentSession` |
| `features/checkout/api/queries.ts` | Query keys and hooks; `staleTime: 0` throughout |
| `features/checkout/pages/` | The form, processing, payment-failed, confirmation |

Responses are parsed rather than cast because the browser is a cached bundle that may be
days older than the deployed function, and the failure mode of a cast is a confirmation
page with no order number on it.

---

## 12A. Payment

### 12A.1 Stripe Checkout, not Elements

A session is created server-side and the customer is redirected to a page Stripe
hosts. The earlier plan assumed Elements — a card form on our own page — which needs
`@stripe/stripe-js` and a publishable key in the bundle.

Checkout removes all of it: **no Stripe script, no card field, and no Stripe
credential of any kind in the browser** — not even the publishable key. The page's
entire job is `window.location.assign(url)`. It is a much smaller surface to get
wrong, and it moves PCI scope onto Stripe rather than onto a bakery's website.

The cost is a redirect away from our design, and a payment page we cannot style
beyond a logo and a colour. For a shop this size that is a good trade.

### 12A.2 The success redirect is not proof of anything

This is the single most important property of the design, and the one a naive
implementation gets wrong.

Stripe sends the customer's browser to `success_url` when they finish. That
establishes exactly one fact: **a browser followed a link.** The URL can be typed,
shared, bookmarked and revisited next week, and somebody who abandoned payment
reaches it as easily as somebody who completed it. Meanwhile a customer whose
payment succeeded may never arrive at all, because they closed the tab.

So nothing on the return path writes anything. `/checkout/processing` reads the
order back from the database and waits for the state the **webhook** put it in. The
confirmation page's heading is chosen from `paymentStatus`, so a customer who
arrives unpaid is told they are unpaid and shown how to pay. "Thank you, your order
is confirmed" appears only when a signature-verified webhook said the money arrived.

The webhook and the redirect race, and usually the webhook wins by a wide margin —
the processing screen is gone in about a second. When it does not, the page says it
is waiting rather than guessing.

### 12A.3 The webhook is the only writer of payment state

`functions/stripe-webhook/`. Verifies the signature over the **raw** body, then
dispatches six events. A missing or bad signature is a 400 — not a 500 — so Stripe
stops rather than retrying a message that will never be accepted.

**Idempotency by claim.** Stripe retries any non-2xx for up to three days and can
deliver the same event more than once regardless. The event id is claimed in
`webhook_events` before any work; `createRow` with an explicit row id is exclusive,
so the second delivery does nothing. The claim is a **lock, not a receipt** — a
failure deletes it so the retry can do the work properly.

### 12A.4 Stock across a payment

Reserved when the order is created, not when it is paid for, so two customers cannot
both buy the last cake while one of them is typing a card number.

The cost is a reservation to release when payment never happens. A Checkout session
lives one hour — chosen against the bakehouse's interest, because the whole time it
is open that cake is off the shelf for everybody else. `checkout.session.expired`
releases the stock and cancels the order.

Three guards stop a replay from inventing inventory: the `webhook_events` claim,
`orders.stockReleasedAt` written in the same transaction as the increments, and
`order_items.stockTaken` so only lines that actually took stock give any back. A
**paid** order is never released, whatever event says otherwise.

A refund deliberately returns nothing to stock: it can happen days later, after the
thing was baked and handed over.

### 12A.5 Retrying a payment

`POST /checkout/pay` creates a fresh session for an order that is still
`pending_payment`. Needed more often than it sounds — a card declined, a customer
who pressed back, a session that timed out while they found their wallet. Without
it the only way forward is to rebuild the basket while the order they already placed
sits holding stock.

It prices from the **order's own snapshots**, never from a fresh look at the
catalogue. They have already agreed a price; re-pricing on the way to the card form
would be indefensible whichever direction it moved.

### 12A.6 Seeing your own order

The confirmation screens need to read an order back, and most customers are guests —
their order carries no row permission, because there is no account to grant one to.

So an order gets an `accessToken` at creation: 32 bytes from `randomBytes`, carried
in the confirmation URL. It is a **read capability for one order** — it cannot change
anything, cannot list orders, and names no other record. A signed-in customer is
authorised by their session instead and never needs it.

`POST /checkout/lookup` answers the same way for "no such order" and "not yours".
Order numbers are sequential, so distinguishing them would be a short walk from
knowing how many orders the bakehouse has taken.

### 12A.7 The basket is cleared last

Not when the order is created — on the confirmation page, once the payment is
settled. Clearing at submit would leave somebody whose card was declined with no
basket *and* no paid order. Holding it means a failed payment can still be retried
and an abandoned one leaves the basket exactly as it was.

---

## 13. Admin architecture

Lazy-loaded `/admin` subtree behind `RequireAdmin` + Appwrite team-scoped write permissions.

### 13.1 The shell (built)

The navigation, layout and shared table/status primitives exist. **No section reads or writes
records yet** — every one of them renders a shell that says so and lists what it will do.

**`/admin` is a sibling of `/`, not a child.** Nested under `RootLayout` it would inherit the
storefront header, the cart drawer and the marketing footer: chrome that is wrong for a tool,
and a cart badge that means nothing to somebody working through the pickup queue. `AdminLayout`
carries its own skip link, focus handling and scroll restoration instead — three lines, and the
right trade.

The shell itself is lazy, not just its pages, so a customer downloads none of it. The main
bundle dropped from 335 kB to 314 kB when the split landed.

| Piece | What it is |
| --- | --- |
| `adminNavigation.ts` | The seven sections, grouped Operations / Catalogue / Site, defined once |
| `AdminNav` | One nav list rendered by both the rail and the drawer |
| `AdminSidebar` | Chocolate rail, `lg` and up; brand, nav, account, sign out |
| `AdminHeader` | Sticky bar: menu button, section name, "View storefront" |
| `AdminMobileNav` | The same links in a `Drawer`, below `lg` |
| `AdminLayout` | The responsive shell the seven screens render into |
| `AdminPageHeader` | The `h1` block every section opens with |
| `AdminPlaceholderPage` | The honest "not built yet" screen, shared by six sections |
| `DataTable` | Records plus the four states, in `components/ui` |
| `StatusBadge` | Lifecycle state, in `components/ui` |

**Logout is not in the navigation.** It is an action, not a destination; putting it in a list of
pages invites a mis-click that ends the session. It sits in the sidebar footer and the drawer
footer, as a `button` rather than a link, because a link that ends a session is something a
browser is entitled to prefetch.

### 13.2 Why the admin looks different

The storefront is warm, rounded and playful. The panel is a tool somebody uses for an hour at a
time and has to read as a different place the instant it loads. It does that **without a second
palette**: same thirteen brand colours, same spacing scale, different proportions.

- Cream and pink recede to accents; a warm-white workspace and a chocolate rail take over.
- Working headings are set in `--font-sans`, not the rounded `--font-display`. The brand lockup
  in the rail keeps the display face, so the panel still reads as Urja's without every table
  title being playful.
- Radii step down from `--radius-card` (20px) to `--radius-md`; shadows go to hairline borders.
- The mobile drawer is light rather than chocolate. A dark sheet over most of a phone screen is
  heavy, and the "different place" job is already done by the time the menu is open.

### 13.3 `DataTable` and `StatusBadge`

Six screens are going to list records, and the part that always goes wrong is not the rows — it
is loading, empty and failure, which get written last, per screen, and end up different on every
page. `DataTable` owns all four states so fixing them is one file rather than six.

It deliberately has **no sorting, pagination, selection or inline editing**. Those are shaped by
the queries behind them — what the backend can order by, how it pages — and building them now
would mean guessing at the API and the interaction. They arrive with the data.

`StatusBadge` takes a semantic intent (`progress`, `success`, `critical`, …) rather than a
colour, so the same state cannot be gold on one screen and blue on another. `progress` and
`warning` currently resolve to the same gold on purpose: they mean different things, and keeping
the names apart is what allows them to diverge later without revisiting call sites.

The storefront's `OrderStatusBadge` stays separate. It speaks to customers ("Being baked"); the
admin queue will speak to the kitchen ("Preparing"). Two audiences, two vocabularies — the same
word in both places would be wrong for one of them.

### 13.4 The dashboard shows no numbers

Every figure is an em dash, and every blank names its reason. Nothing writes to `orders` yet, so
there is no revenue to total and no queue to count.

Filling a dashboard with plausible sample data to make the layout reviewable would be the single
most dangerous thing on that screen: a dashboard is read at a glance and acted on, and a
plausible number is indistinguishable from a real one. An em dash beside "no orders exist yet"
cannot be misread. `MetricCard` has no default, sample or illustrative value — the absence is
structural, not a convention someone has to remember.

The **setup panel** below the metrics is the opposite: every row is computed from the actual
environment the build is running against — whether Appwrite is configured, which catalogue is
being served, whether the order Function has an id, whether payments are on. Those are the
questions somebody opening the panel for the first time will have, and they can be answered
honestly today.

### 13.5 Category management (built)

The first screen in the panel that reads and writes real records.

**Order is moved, not typed.** There is no sort-order field on the form. A
position that has to be entered is a position that gets entered wrong — two
categories at 3, nothing at 1 — and the bakehouse arranges this list by looking
at it. Move up and move down renumber the whole sequence as `0…n-1`, writing
only the rows whose position actually changed. Renumbering rather than swapping
neighbours is also self-healing: rows created in the Appwrite console all arrive
with the same `sortOrder`, and one reorder repairs them.

**Two destructive actions, two different answers.** Hiding a category is
reversible in one click, so it confirms once and says that products stay where
they are. Deleting is refused outright while any product still points at the
category: a deleted category leaves its products referencing an id that resolves
to nothing. The dialog counts products when it opens rather than trusting the
page's data, and `deleteCategory` counts **again** immediately before the
delete, because somebody in another browser may have filed a product into it in
between. When deletion is blocked the dialog does not just complain — its
primary action becomes "Hide it instead".

**The slug stops following the name.** While creating, typing a name fills the
web address in. That stops the moment the address is edited by hand, and never
happens at all when editing an existing category: a slug is a public URL that
customers may have bookmarked, and rewriting it because somebody fixed a typo in
the name would break every link without saying so.

**A picture cannot be saved without a description.** The two are one field in
the form, because separating them is how alt text ends up empty. The description
is *not* used on the storefront tile — there the whole tile is one link that
already announces the category, so the image is decorative inside it and
correctly carries `alt=""`. It is used in the admin list and the editor preview,
and the field's hint says so, because somebody asked to write alt text deserves
to know where it will be read. With no picture at all, the branded placeholder
renders in its place.

**`adminCategoryRepository` always talks to Appwrite**, in every environment,
unlike `categoryRepository`, which falls back to fixtures when
`catalogSource` is `development`. That fallback is right for a shop that must
render before the catalogue is seeded and badly wrong for an editor: an admin
who changes a category expects it to reach the bakehouse, not a JavaScript array
that resets on refresh. Same reasoning as `orderRepository`.

**Enforcement is Appwrite's.** Nothing in the repository checks whether the
caller is an admin, because nothing there could. `categories` grants create,
update and delete to `Team:admins`, evaluated server-side per request — already
verified by attempt (CONFIGURATION_STATUS §7). The repository's job is to report
a refusal clearly, not to prevent one.

### 13.6 Product management — standard products (built)

`/admin/products`, `/admin/products/new`, `/admin/products/:productId`. Cakes are deliberately
absent: they need `product_variants` and `product_flavours` rows alongside the product, which is a
different editor with a different shape, and pretending one form does both is how you get a
brownie with a weight. `type` is written as `standard` on create.

**React Hook Form arrives here, and only here.** The sign-up form has three fields and is fine
with `useState`. This one has seventeen, two of them long prose, and re-rendering all of them on
every keystroke is the difference between a form that feels instant and one that lags while
somebody writes an ingredients list. `zodResolver` means the schema doing the validating is the
same one describing the shape. `useWatch` rather than the `watch()` from `useForm` — the latter
cannot be memoized, so it re-runs on every render and defeats the point of an uncontrolled form.

**An update writes only the columns this form owns.** `badges`, `dietaryTags`, `storageInfo`,
`pickupInfo`, `compareAtPriceCents` and `isBestSeller` are not on it, so they are not sent —
otherwise editing an SEO title would silently clear a product's dietary tags. Creation is the
opposite: it writes *every* column with an explicit value, because the live table has no defaults
and an omitted column is stored as `null`. Verified live: badges set outside the form survive an
edit.

**Money is entered in dollars and stored in cents**, converted by the schema so the field never
holds a value in a unit nobody types in. The regex runs before the conversion, so `12.999` is
rejected rather than quietly rounded — a third decimal is usually a typo, and turning it into
$13.00 hides that. `Math.round` is still needed afterwards: `Number('19.99') * 100` is
`1998.9999999999998`, and truncating prices the product a cent low.

**Search is client-side**, matching name, slug and SKU together. The table carries a fulltext
index on `name` alone, and the thing people paste into a product search is usually a SKU.
Filtering the loaded list answers on every keystroke with no debounce. That is right for a
bakehouse catalogue and wrong for ten thousand rows; when the list stops fitting in one fetch this
moves server-side and gains pagination, and the index is already there. Filters live in
`useSearchParams`, so a filtered list is a link somebody can send.

**Deletion is refused once the product has been sold.** An order line snapshots the name and price
it was bought at, so deleting the product does not corrupt a receipt — what it destroys is the
bakehouse's own ability to ask what that product sold in, since `productId` becomes an id
resolving to nothing. The dialog's primary action becomes "Hide it instead", and that path flips
one column rather than resubmitting the form, so it cannot save half-finished edits sitting behind
the dialog. Deleting an unsold product takes its `product_images` rows with it; the image *files*
stay in storage, for the same reason category images do.

### 13.7 Cake products, and the flavour library

**Flavours are a library, pairings are not.** "Belgian Chocolate" is one thing the bakehouse
makes, defined once at `/admin/flavours` and offered by whichever cakes want it — storing the
name per cake would mean renaming it in six places and getting it wrong in one. What is *not*
shared is the pairing: `product_flavours` carries the surcharge, the default flag and the active
flag, because pistachio may add $4 to a small cake and $8 to a large one. **Nothing forces two
cakes to offer the same flavours, or the same prices for them.**

**All eight weights are always on screen; none is assumed.** The tick box is what turns a row
into a `product_variants` row, so a cake offering only 1 kg and 2 kg is the normal case rather
than a special one. Each weight carries its own typed price — a 2 kg cake is not twice the price
of a 1 kg one, the ingredients scale and the labour does not — and there is deliberately no
"calculate from" control, which would be wrong more often than right and quietly so. The rows
stay mounted when unticked, so what was typed survives a change of mind and React Hook Form is
not rebuilding a field array on every click.

**The advertised price is derived, not typed.** A cake's `basePriceCents` is the cheapest weight
that is actually available, so the shop's "From $48" is a price somebody can pay. It is
re-derived *after* the weights are written, so a weight whose save failed cannot leave the
product advertising a price it does not offer.

**The kind of product is fixed after creation.** Turning a cake into a standard product would
orphan its weights and flavours; the reverse would leave it with no price. Neither is a thing to
do by accident from a dropdown, so the editor shows the kind as text and says why.

**Un-offering a weight does not always delete it.** One that has never been ordered is deleted;
one that appears on an order is kept and switched off, because `order_items` stores the
`variantId` alongside its snapshot and deleting the row would leave that pointing at nothing.
Since the storefront only offers active variants, deactivating removes it from sale just as
completely, with the history intact. The same rule applies to flavour pairings.

**There is no transaction.** Appwrite has none, so saving a cake is a product write followed by
variant and flavour writes. The order is chosen so a partial failure leaves something coherent —
product first (everything points at it), then weights (which carry the price), then flavours
(which are additive) — and the editor refetches, so what the admin sees afterwards is what is
actually stored rather than what they typed. This is stated in the code rather than hidden.

### 13.8 Product images

**Reading is public, writing is admin.** The `bakehouse-media` bucket and the `product_images`
table are both `read("any")` with create, update and delete granted to `Team:admins` alone,
enforced by Appwrite on every request. A shop whose photographs 403 is not a shop; an upload from
a customer's browser is refused regardless of what any component allows. Full table in
APPWRITE_SETUP §7.5.

**The placeholder system stays, deliberately.** Most products have no photography yet and some
may never get any. `AppImage` keeps falling back to the branded placeholder when a product has no
images *or* when an image fails to load, and the manager's empty state says so plainly rather
than implying something is broken.

**Alt text is asked for before the file, not after.** The field sits above the picker and the
upload is refused without it. Alt text collected afterwards is alt text written to dismiss a
warning; asked for first, while the person still has the picture in mind, it describes what the
picture shows. A product photograph is never decorative — it is often the only thing
distinguishing two cakes. The database agrees: `product_images.alt` is a required column, and a
row without it is refused with a 400.

**Rows and files are deleted together, row first.** Every file was uploaded by this module and is
referenced by exactly one row, so leaving files behind would grow the bucket forever on a
two-gigabyte plan. The row goes first because a row pointing at a missing file renders as a
broken image, while a file with no row is a few kilobytes nobody sees — if only one can succeed,
that is the one to be left with. Deleting the primary promotes the next image, so a product with
photography never falls back to the placeholder because the marked one was the one removed.

This is the opposite of the category image field, which leaves files alone. There the id is a
value in a form somebody could have pasted; here this module owns the whole lifecycle.

### 13.9 Shared pieces this screen added

- **`useDialogBehavior`** — the focus trap, Escape, scroll lock and focus return
  extracted from `Drawer`. Two hand-rolled focus traps is two chances to get one
  subtly wrong, and the wrong one is always the least-used — which for a
  confirmation dialog is exactly the one somebody is relying on.
- **`Modal`** and **`ConfirmDialog`** — built on that hook, so the drawer and the
  dialogs behave identically. The confirm button says what it does ("Delete
  category"), never "Yes": people read buttons before prose.
- **`lib/forms/fieldErrors`** — `fieldErrors` and `errorProp` moved out of the
  auth feature, which is not their owner.

### 13.10 Still to build

- **Dashboard:** KPI cards (total orders, new, preparing, ready for pickup, today's revenue,
  low-stock count) and a recent-orders table. KPIs come from a `admin-metrics` query
  (aggregated in an Appwrite Function once order volume makes client aggregation impractical).
- **Orders:** filterable queue by status/date, detail view with the full item breakdown,
  customer contact, pickup slot, and a status transition control that enforces the legal
  lifecycle (no jumping from `pending_payment` to `completed`). Every transition writes an
  audit entry.
- **Customers, Content, Settings:** CRUD over the corresponding collections.
- Admin forms are zod-validated with the same schemas the storefront uses to read the data,
  so a malformed product cannot be saved.

---

## 14. Appwrite architecture

Full, click-by-click provisioning instructions live in **`docs/APPWRITE_SETUP.md`**. Summary:

- **Client:** one singleton in `lib/appwrite/client.ts` (`Client`, `Account`, `Databases`,
  `Storage`, `Teams`, `Functions`), configured from validated env in `lib/env.ts`.
- **IDs from env only.** No database, collection, or bucket ID is ever hardcoded in a
  component; `lib/appwrite/ids.ts` re-exports them typed.
- **Never expose an API key in the browser.** Only `VITE_APPWRITE_ENDPOINT` and
  `VITE_APPWRITE_PROJECT_ID` (plus non-secret resource IDs) reach Vite. Anything privileged
  runs in an Appwrite Function.
- **Collections (v1):** `products`, `product_variants`, `product_flavours`, `categories`,
  `orders`, `order_items`, `customer_profiles`, `addresses`, `pickup_slots`, `testimonials`,
  `content_blocks`, `pages`, `site_settings`, `contact_messages`, `counters`.
- **Bucket:** `bakehouse-media` — one bucket, a free-plan constraint. See §17.
- **Mapping layer:** Appwrite documents are never passed into components. Each feature's
  `types.ts` exports `toProduct(doc)`, `toOrder(doc)` etc., converting `$id`/`$createdAt` and
  cents into domain types. This isolates the app from Appwrite's schema and from the
  Collections→Tables naming change in newer Appwrite versions.
- **Error handling:** `lib/appwrite/errors.ts` maps `AppwriteException` codes (401, 404, 409, 429) to typed app errors with user-facing copy.

---

## 15. Stripe architecture (deferred — do not implement until asked)

Recorded now so nothing built earlier blocks it.

- **Client:** `@stripe/stripe-js` + `@stripe/react-stripe-js`, Payment Element, initialised
  with `VITE_STRIPE_PUBLISHABLE_KEY` (publishable keys are safe in the browser).
- **Server:** `stripe-payment-intent` Appwrite Function creates a PaymentIntent for the
  **server-computed** order total in CAD and returns only the `client_secret`.
- **Webhook:** `stripe-webhook` Function verifies the signature with `STRIPE_WEBHOOK_SECRET`
  and is the only thing that marks an order paid (`payment_succeeded` → `confirmed`,
  `payment_failed` → keep `pending_payment`, `charge.refunded` → `refunded`). The browser's
  success redirect is a UI hint, never the source of truth.
- **Secrets** (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) exist only as Appwrite Function
  environment variables. They are never prefixed `VITE_` and never committed.
- Saved cards ("Save card for future orders" in the blueprint) use a Stripe Customer created
  on first purchase and stored as `stripeCustomerId` on `customer_profiles`.

---

## 16. Permissions model

Enforced by Appwrite document/collection permissions (the client SDK cannot escalate).

| Collection                                                       | Read                                  | Create                                   | Update                           | Delete        |
| ---------------------------------------------------------------- | ------------------------------------- | ---------------------------------------- | -------------------------------- | ------------- |
| `products`, `product_variants`, `product_flavours`, `categories` | `Any`                                 | `Team:admins`                            | `Team:admins`                    | `Team:admins` |
| `testimonials`, `content_blocks`, `pages`, `site_settings`       | `Any`                                 | `Team:admins`                            | `Team:admins`                    | `Team:admins` |
| `pickup_slots`                                                   | `Any`                                 | `Team:admins`                            | Function/API key + `Team:admins` | `Team:admins` |
| `orders`                                                         | document-level: owner + `Team:admins` | **API key only** (create-order Function) | `Team:admins` + Function         | `Team:admins` |
| `order_items`                                                    | document-level: owner + `Team:admins` | **API key only**                         | `Team:admins`                    | `Team:admins` |
| `customer_profiles`, `addresses`                                 | document-level: owner + `Team:admins` | `Users` (own)                            | owner                            | owner         |
| `contact_messages`                                               | `Team:admins`                         | `Any` (or `Users`)                       | `Team:admins`                    | `Team:admins` |
| `counters`                                                       | none                                  | API key only                             | API key only                     | none          |

Principles:

- Guests read the catalogue and CMS; nothing else.
- Customers read and write only their own documents, enforced by per-document permissions
  written at creation time (`Permission.read(Role.user(userId))`).
- **No client can create or price an order.** Order writes require the server API key.
- Admin capability is team membership, checked by the server on every write.

---

## 17. Storage

**One bucket.** The Appwrite Cloud free plan allows a single bucket per project, so every file
lives in `bakehouse-media`. Buckets are not folders and every file is reached by id from a
database row, so nothing depended on the separation — see APPWRITE_SETUP.md §7.

| Bucket            | Contents                                             | Read  | Write         | Limits                                                                          |
| ----------------- | ---------------------------------------------------- | ----- | ------------- | ------------------------------------------------------------------------------- |
| `bakehouse-media` | product photography, CMS/hero imagery, logo, favicon | `Any` | `Team:admins` | 10 MB, `jpg/jpeg/png/webp/avif/svg/ico`, encryption on, antivirus on, no compression |

- Roles are distinguished by a **file-id prefix**: `prod-`, `cont-`, `brand-`.
- The frontend still reads a bucket id **per role** (`imageBuckets.product/.content/.brand`), all
  falling back to `VITE_APPWRITE_BUCKET_MEDIA`. Splitting into three buckets on a paid plan is a
  configuration change, not a code change.

- Files are referenced by `fileId`; URLs are built at render time by `ProductImage` using
  Appwrite's preview endpoint with explicit `width`/`height`/`quality`/`output=webp`, and
  `srcSet` for 1×/2×.
- **Appwrite's `/preview` transformation endpoint is a paid feature**, so on this plan images are
  served through `/view` exactly as uploaded, with no `srcSet`. `buildAppwriteImageUrl` picks the
  endpoint from `appwriteConfig.imageTransforms`, which is off by default — one environment
  variable restores resizing after an upgrade. This was found by attempting a real upload: every
  `/preview` request returned 403, including one carrying a privileged API key. It mattered more
  than a 403 usually does, because `AppImage` falls back to the placeholder whenever an image
  fails to load — so the wrong endpoint produces no error, just a site that shows placeholders
  forever while real photography sits in the bucket.
- Because originals are served as-is, upload size is a page-weight decision rather than a storage
  one. The admin image field says so and warns above 300 KB, advisory rather than blocking.
- Admin uploads go through an `ImageUploader` that validates type/size client-side before the
  request, then stores the returned `fileId` on the product/content document.
- Placeholders (§6.4) are local files in `public/placeholders/`, not bucket objects, so the
  site renders with an empty Appwrite project.

---

## 18. CMS

Marketing copy must be editable without a deploy.

- **`content_blocks`** — keyed singleton blocks (`home.hero`, `home.about`, `home.whos_urja`,
  `home.badges`, `footer.columns`, `announcement.bar`). Each stores a `payload` JSON string
  validated against a per-key zod schema on read; unknown/invalid payloads fall back to
  hardcoded defaults so the site never breaks on bad content.
- **`testimonials`** — name, quote, rating, `isPublished`, `sortOrder` (the "What Our
  Customers Say" carousel).
- **`pages`** — slug-addressed long-form pages (About, FAQ, Ingredients, Returns, Privacy,
  Terms) with title, body, and SEO fields.
- **`site_settings`** — one document: pickup address, opening hours, pickup fee, contact
  email/phone, social links, announcement toggle.
- All CMS queries are cached for 30 minutes and prefetched at boot; admin edits invalidate the
  matching key.

---

## 19. Testing

| Layer         | Tool                                                                    | Scope                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Unit          | Vitest                                                                  | pricing (`features/products/pricing.ts`), cart reducers, money/date formatters, zod schemas, Appwrite→domain mappers                   |
| Component     | Vitest + Testing Library + `jsdom`                                      | primitives, ProductCard, WeightPriceSelector, cart line item, forms (validation + a11y roles)                                          |
| Integration   | Vitest + MSW (mocking Appwrite REST)                                    | shop filtering, add-to-cart, checkout step transitions, auth guards                                                                    |
| E2E           | Playwright                                                              | browse → configure cake → cart → checkout → confirmation; login/signup; admin edits a product and moves an order through its lifecycle |
| Static        | `tsc --noEmit`, ESLint (`typescript-eslint`, `react-hooks`, `jsx-a11y`) | every commit                                                                                                                           |
| Accessibility | `@axe-core/playwright` on key pages                                     | homepage, shop, product, cart, checkout                                                                                                |

Non-negotiables: **pricing and cart identity logic must have unit tests before the checkout
UI is built**, and the `create-order` Function gets its own test suite — those are where money
bugs live. Target ≥80 % coverage on `lib/` and `features/*/api|pricing`, no coverage target on
presentational components.

Scripts: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`,
`npm run build` — all four of the first must pass before any feature is called done, per
`Plans/CLAUDE.md`.

---

## 20. Deployment

- **Build:** `vite build` → static `dist/`. Target modern evergreen browsers.
- **Hosting:** any static host with SPA rewrite (`/* → /index.html`). Recommended:
  Cloudflare Pages or Netlify (both free-tier sufficient, custom domain, automatic HTTPS).
  Appwrite Sites is a viable alternative if the team wants one vendor.
- **Environments:** `production` (main branch) and `preview` (pull requests). Ideally two
  Appwrite projects, `urjas-bakehouse-prod` and `urjas-bakehouse-dev`, so test orders never
  touch live data.
- **Env vars** are set in the host's dashboard, never committed. `.env.example` is the
  authoritative list; `lib/env.ts` fails the build loudly if a required var is missing.
- **CI (GitHub Actions):** on PR run `typecheck → lint → test → build`; on merge to `main`
  build and deploy. Appwrite Functions deploy via the Appwrite CLI in a separate job.
- **Security headers** (via host config): CSP allowing `self` + the Appwrite endpoint +
  Stripe domains, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  HSTS.
- **Domain:** custom domain must be added as a **Web platform** in Appwrite or every request
  is blocked by CORS (see `APPWRITE_SETUP.md` §2).
- **Monitoring:** Appwrite console logs for Functions; optional Sentry for the client later.

---

## 21. Phased delivery

| Phase                        | Deliverable                                                                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0. Foundation**            | Vite + React + TS scaffold, Tailwind tokens, ESLint/Prettier, folder skeleton, `lib/env.ts`, Appwrite client, placeholder image components, layouts, router with stub pages. |
| **1. Design system**         | UI primitives, Header/Footer/MobileNav, Storybook-less component demo route (dev only).                                                                                      |
| **2. Catalogue (read-only)** | Appwrite collections provisioned, products/categories queries, Homepage, Shop with filters, both product detail variants.                                                    |
| **3. Cart**                  | Zustand cart, drawer, cart page, pricing module + unit tests, revalidation.                                                                                                  |
| **4. Auth & account**        | Signup/login/recovery, AuthProvider, guards, profile, addresses.                                                                                                             |
| **5. Checkout (no payment)** | 3-step flow, pickup slots, `create-order` Function, order confirmation, My Orders.                                                                                           |
| **6. Admin**                 | Dashboard, orders queue, product CRUD incl. flavours/weights/images, categories, content, settings.                                                                          |
| **7. Stripe**                | Payment Element, PaymentIntent Function, webhook, refunds — **only when explicitly requested.**                                                                              |
| **8. Content & polish**      | CMS blocks, testimonials, static pages, SEO/meta/OG, a11y audit, Lighthouse pass.                                                                                            |
| **9. Real imagery**          | Replace placeholders with final artwork; optimise and upload to buckets.                                                                                                     |
| **10. Launch**               | CI/CD, production Appwrite project, domain, headers, monitoring.                                                                                                             |

---

## 22. Assumptions and open decisions

Assumptions made in this plan (flag any that are wrong before Phase 0):

1. Pickup only — no shipping, no delivery zones, no shipping-rate logic. (Blueprint says so.)
2. Currency is CAD only; single storefront locale `en-CA`; no i18n framework in v1.
3. Guest checkout is allowed; accounts are optional but encouraged.
4. **Confirmed:** prices are tax-inclusive. HST is not itemised at checkout for v1, so no
   tax line appears in the cart, checkout summary, order confirmation, or order emails.
   `taxRateBps` on `site_settings` stays `0` and `taxCents` on every order is `0`. The fields
   exist so tax can be switched on later without a schema migration — the calculation would
   then live in `create-order` (server-side) and surface as one extra summary line.
5. Inventory is a simple per-product / per-variant counter with no reservations before payment.
6. SPA (no SSR). If organic search becomes a priority, prerendering is the additive next step.

Decisions that need sign-off (tracked in `CONFIGURATION_STATUS.md`):

- Tailwind v4 vs CSS Modules for styling.
- React Router v7 vs TanStack Router.
- Appwrite **Cloud** vs self-hosted.
- Hosting target (Cloudflare Pages / Netlify / Appwrite Sites).
- Transactional email provider for order confirmations (Resend / SendGrid / Appwrite Messaging).
