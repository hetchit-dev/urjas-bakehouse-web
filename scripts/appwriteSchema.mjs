/**
 * The complete Appwrite schema, as data.
 *
 * One declarative description of every table, used by `setupAppwrite.mjs` to
 * provision them. Keeping it as data rather than a sequence of API calls means
 * it can be read as documentation, diffed in review, and checked against
 * docs/APPWRITE_SETUP.md §5.
 *
 * ## Column types
 *
 * `varchar(size)` — a bounded string, stored as VARCHAR.
 * `text`          — unbounded prose, stored as TEXT.
 * `email`, `url`  — format-validated strings.
 * `integer(min,max)`, `boolean`, `enum(elements)`, `datetime`.
 *
 * **Why the varchar/text distinction matters.** Appwrite stores a VARCHAR
 * inline in the row, and MySQL caps a row at 65,535 bytes. With utf8mb4 at 4
 * bytes per character, a `varchar(5000)` consumes 20,000 of that budget on its
 * own — so a table with several long prose columns hits
 * "maximum number or size of columns reached" and the column silently fails to
 * create. A TEXT column stores its contents outside the row and costs only a
 * small pointer. Every prose field below is therefore `text`, and `varchar` is
 * reserved for identifiers, labels and short codes.
 *
 * Appwrite also rejects a column that is both required and defaulted, so where
 * both would apply the column is optional with a default.
 */

export const DATABASE_ID = 'bakehouse'
export const DATABASE_NAME = "Urja's Bakehouse"

/** Weights the bakehouse can produce, in grams. Mirrors CAKE_WEIGHTS_GRAMS. */
export const CAKE_WEIGHTS_GRAMS = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000]

export const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
  'refunded',
]

export const PAYMENT_STATUSES = ['unpaid', 'processing', 'paid', 'failed', 'refunded']

/**
 * Permission presets. Each maps to a builder in `setupAppwrite.mjs`.
 *
 * - `public_read_admin_write` — the catalogue and CMS. Anyone reads; admins write.
 * - `admin_only_no_create`    — orders. **No role may create**: only the
 *                               `create-order` Function, which uses a server API
 *                               key and bypasses table permissions, may write one.
 *                               This is what makes price tampering impossible.
 * - `owner_managed`           — customer data. Row security carries per-row
 *                               owner permissions written at creation time.
 * - `public_create_admin_read` — the contact form.
 * - `server_only`             — no permissions at all; API key access only.
 */
export const PERMISSION_PRESETS = {
  PUBLIC_READ_ADMIN_WRITE: 'public_read_admin_write',
  ADMIN_ONLY_NO_CREATE: 'admin_only_no_create',
  OWNER_MANAGED: 'owner_managed',
  PUBLIC_CREATE_ADMIN_READ: 'public_create_admin_read',
  SERVER_ONLY: 'server_only',
}

const P = PERMISSION_PRESETS

/* ========================================================================== */
/*  Catalogue                                                                 */
/* ========================================================================== */

const CATALOG_TABLES = [
  {
    id: 'categories',
    name: 'Categories',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'varchar', size: 128, required: true },
      { key: 'slug', type: 'varchar', size: 128, required: true },
      { key: 'description', type: 'text' },
      { key: 'imageFileId', type: 'varchar', size: 64 },
      { key: 'imageAlt', type: 'varchar', size: 300 },
      { key: 'sortOrder', type: 'integer', min: 0, max: 9999, default: 0 },
      { key: 'isActive', type: 'boolean', default: true },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      { key: 'idx_active_sort', type: 'key', attributes: ['isActive', 'sortOrder'], orders: ['ASC', 'ASC'] },
    ],
  },

  {
    id: 'products',
    name: 'Products',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'varchar', size: 200, required: true },
      { key: 'slug', type: 'varchar', size: 200, required: true },
      { key: 'shortDescription', type: 'varchar', size: 300 },
      // Prose: TEXT, so it costs a pointer rather than 20KB of the row budget.
      { key: 'description', type: 'text' },
      { key: 'categoryId', type: 'varchar', size: 64, required: true },
      // Denormalised so a product grid is one query, not one per card.
      { key: 'categoryName', type: 'varchar', size: 128 },
      { key: 'categorySlug', type: 'varchar', size: 128 },
      { key: 'type', type: 'enum', elements: ['standard', 'cake'], default: 'standard' },
      // All money is integer cents. Max is $100,000.
      { key: 'basePriceCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'compareAtPriceCents', type: 'integer', min: 0, max: 10000000 },
      { key: 'currency', type: 'varchar', size: 3, default: 'CAD' },
      { key: 'sku', type: 'varchar', size: 64 },
      { key: 'stock', type: 'integer', min: 0, max: 100000, default: 0 },
      { key: 'lowStockThreshold', type: 'integer', min: 0, max: 100000, default: 5 },
      { key: 'trackInventory', type: 'boolean', default: true },
      { key: 'badges', type: 'varchar', size: 32, array: true },
      { key: 'dietaryTags', type: 'varchar', size: 32, array: true },
      { key: 'ingredients', type: 'text' },
      { key: 'allergens', type: 'text' },
      { key: 'servingInfo', type: 'text' },
      { key: 'storageInfo', type: 'text' },
      { key: 'pickupInfo', type: 'text' },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'allowsMessage', type: 'boolean', default: false },
      { key: 'messageMaxLength', type: 'integer', min: 0, max: 200, default: 40 },
      { key: 'isFeatured', type: 'boolean', default: false },
      { key: 'isBestSeller', type: 'boolean', default: false },
      { key: 'sortOrder', type: 'integer', min: 0, max: 9999, default: 0 },
      { key: 'seoTitle', type: 'varchar', size: 200 },
      { key: 'seoDescription', type: 'varchar', size: 300 },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      { key: 'idx_category_active', type: 'key', attributes: ['categoryId', 'isActive'], orders: ['ASC', 'ASC'] },
      { key: 'idx_active_sort', type: 'key', attributes: ['isActive', 'sortOrder'], orders: ['ASC', 'ASC'] },
      { key: 'idx_price', type: 'key', attributes: ['basePriceCents'], orders: ['ASC'] },
      { key: 'idx_type', type: 'key', attributes: ['type'], orders: ['ASC'] },
      { key: 'idx_bestseller', type: 'key', attributes: ['isBestSeller'], orders: ['ASC'] },
      { key: 'idx_featured', type: 'key', attributes: ['isFeatured'], orders: ['ASC'] },
      { key: 'idx_search', type: 'fulltext', attributes: ['name'], orders: ['ASC'] },
    ],
  },

  {
    id: 'product_images',
    name: 'Product Images',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'varchar', size: 64, required: true },
      { key: 'fileId', type: 'varchar', size: 64, required: true },
      // Required: an image with no description is unusable to a screen reader.
      { key: 'alt', type: 'varchar', size: 300, required: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
      { key: 'isPrimary', type: 'boolean', default: false },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      { key: 'idx_product_sort', type: 'key', attributes: ['productId', 'sortOrder'], orders: ['ASC', 'ASC'] },
      { key: 'idx_product_primary', type: 'key', attributes: ['productId', 'isPrimary'], orders: ['ASC', 'ASC'] },
    ],
  },

  {
    id: 'cake_flavours',
    name: 'Cake Flavours',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'varchar', size: 64, required: true },
      { key: 'slug', type: 'varchar', size: 64, required: true },
      { key: 'description', type: 'text' },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      { key: 'idx_active_sort', type: 'key', attributes: ['isActive', 'sortOrder'], orders: ['ASC', 'ASC'] },
    ],
  },

  {
    id: 'product_flavours',
    name: 'Product Flavours',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'varchar', size: 64, required: true },
      { key: 'flavourId', type: 'varchar', size: 64, required: true },
      // May be negative, so a flavour can be offered at a discount.
      { key: 'priceDeltaCents', type: 'integer', min: -10000000, max: 10000000, default: 0 },
      { key: 'isDefault', type: 'boolean', default: false },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      { key: 'idx_flavour', type: 'key', attributes: ['flavourId'], orders: ['ASC'] },
      { key: 'idx_product_flavour', type: 'key', attributes: ['productId', 'flavourId'], orders: ['ASC', 'ASC'] },
      { key: 'idx_product_sort', type: 'key', attributes: ['productId', 'sortOrder'], orders: ['ASC', 'ASC'] },
    ],
  },

  {
    id: 'product_variants',
    name: 'Product Variants',
    group: 'catalogue',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'varchar', size: 64, required: true },
      /*
       * An enum, not a free integer: the bakehouse produces eight tins, so an
       * arbitrary 1,750g cake is a data-entry mistake, not a product. A cake
       * supports a weight only by having a row here — which is how each cake
       * chooses its own subset.
       */
      { key: 'weightGrams', type: 'enum', elements: CAKE_WEIGHTS_GRAMS.map(String), required: true },
      // Independent per weight. Never derived from another tier.
      { key: 'priceCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'sku', type: 'varchar', size: 64 },
      { key: 'stock', type: 'integer', min: 0, max: 100000, default: 0 },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      { key: 'idx_product_weight', type: 'key', attributes: ['productId', 'weightGrams'], orders: ['ASC', 'ASC'] },
      { key: 'idx_product_active', type: 'key', attributes: ['productId', 'isActive'], orders: ['ASC', 'ASC'] },
      { key: 'idx_sku', type: 'key', attributes: ['sku'], orders: ['ASC'] },
    ],
  },
]

/* ========================================================================== */
/*  Ordering                                                                  */
/* ========================================================================== */

const ORDER_TABLES = [
  {
    id: 'orders',
    name: 'Orders',
    group: 'orders',
    permissions: P.ADMIN_ONLY_NO_CREATE,
    rowSecurity: true,
    columns: [
      { key: 'orderNumber', type: 'varchar', size: 32, required: true },
      { key: 'userId', type: 'varchar', size: 64 },
      { key: 'email', type: 'email', required: true },
      { key: 'firstName', type: 'varchar', size: 100, required: true },
      // Optional: mononyms are real, and requiring a surname to buy a brownie
      // turns customers away. See `splitName` in features/auth/types.ts.
      { key: 'lastName', type: 'varchar', size: 100 },
      { key: 'phone', type: 'varchar', size: 32, required: true },
      { key: 'status', type: 'enum', elements: ORDER_STATUSES, default: 'pending_payment' },
      { key: 'paymentStatus', type: 'enum', elements: PAYMENT_STATUSES, default: 'unpaid' },
      { key: 'paymentMethod', type: 'enum', elements: ['stripe', 'pay_at_pickup'] },
      { key: 'subtotalCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'pickupFeeCents', type: 'integer', min: 0, max: 10000000, default: 0 },
      // Stays 0 — v1 prices are tax-inclusive and HST is not itemised.
      { key: 'taxCents', type: 'integer', min: 0, max: 10000000, default: 0 },
      { key: 'discountCents', type: 'integer', min: 0, max: 10000000, default: 0 },
      { key: 'totalCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'currency', type: 'varchar', size: 3, default: 'CAD' },
      { key: 'itemCount', type: 'integer', min: 0, max: 10000, default: 0 },
      { key: 'pickupDate', type: 'datetime', required: true },
      { key: 'pickupSlotId', type: 'varchar', size: 64 },
      { key: 'pickupWindow', type: 'varchar', size: 64 },
      { key: 'pickupLocation', type: 'varchar', size: 300 },
      { key: 'customerNote', type: 'text' },
      { key: 'adminNote', type: 'text' },
      { key: 'marketingOptIn', type: 'boolean', default: false },
      // Required so the unique index below cannot collide across empty values.
      { key: 'idempotencyKey', type: 'varchar', size: 64, required: true },
      /*
       * An unguessable handle for one order, generated at creation and put in
       * the confirmation URL. It is what lets a **guest** see the order they
       * just placed: a guest order carries no per-row permission, so there is
       * no session that could read it otherwise. Signed-in customers never need
       * it — their own row permission is enough.
       */
      { key: 'accessToken', type: 'varchar', size: 64 },
      { key: 'stripeCheckoutSessionId', type: 'varchar', size: 255 },
      { key: 'stripePaymentIntentId', type: 'varchar', size: 64 },
      { key: 'stripeChargeId', type: 'varchar', size: 64 },
      /*
       * When the reserved stock was given back. Set once, by the webhook, when
       * a checkout session expires. Its presence is what stops a replayed or
       * duplicated event from inflating the shelf a second time — belt and
       * braces alongside the `webhook_events` claim.
       */
      { key: 'stockReleasedAt', type: 'datetime' },
      { key: 'confirmedAt', type: 'datetime' },
      { key: 'readyAt', type: 'datetime' },
      { key: 'completedAt', type: 'datetime' },
      { key: 'cancelledAt', type: 'datetime' },
    ],
    indexes: [
      { key: 'idx_order_number', type: 'unique', attributes: ['orderNumber'], orders: ['ASC'] },
      { key: 'idx_idempotency', type: 'unique', attributes: ['idempotencyKey'], orders: ['ASC'] },
      { key: 'idx_user', type: 'key', attributes: ['userId'], orders: ['ASC'] },
      { key: 'idx_status_pickup', type: 'key', attributes: ['status', 'pickupDate'], orders: ['ASC', 'ASC'] },
      { key: 'idx_pickup_date', type: 'key', attributes: ['pickupDate'], orders: ['DESC'] },
      { key: 'idx_email', type: 'key', attributes: ['email'], orders: ['ASC'] },
      { key: 'idx_payment_intent', type: 'key', attributes: ['stripePaymentIntentId'], orders: ['ASC'] },
    ],
  },

  {
    id: 'order_items',
    name: 'Order Items',
    group: 'orders',
    permissions: P.ADMIN_ONLY_NO_CREATE,
    rowSecurity: true,
    columns: [
      { key: 'orderId', type: 'varchar', size: 64, required: true },
      { key: 'orderNumber', type: 'varchar', size: 32, required: true },
      { key: 'productId', type: 'varchar', size: 64, required: true },
      // Snapshots. Never recalculated — a price change must not rewrite history.
      { key: 'productName', type: 'varchar', size: 200, required: true },
      { key: 'productSlug', type: 'varchar', size: 200 },
      // The SKU as it read at purchase. Optional because not every product has
      // one, and a cake takes its variant's SKU rather than the product's.
      { key: 'sku', type: 'varchar', size: 64 },
      { key: 'imageFileId', type: 'varchar', size: 64 },
      { key: 'type', type: 'enum', elements: ['standard', 'cake'], default: 'standard' },
      { key: 'variantId', type: 'varchar', size: 64 },
      { key: 'variantLabel', type: 'varchar', size: 64 },
      { key: 'weightGrams', type: 'integer', min: 0, max: 10000 },
      { key: 'flavourId', type: 'varchar', size: 64 },
      { key: 'flavourLabel', type: 'varchar', size: 64 },
      { key: 'message', type: 'varchar', size: 200 },
      { key: 'unitPriceCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'quantity', type: 'integer', min: 1, max: 1000, required: true },
      { key: 'lineTotalCents', type: 'integer', min: 0, max: 10000000, required: true },
      // Position on the receipt, assigned at creation. Without it the lines
      // come back in whatever order the database returns them, which is not
      // promised to be stable — a receipt that reshuffles between two loads
      // looks like a different order.
      { key: 'lineNumber', type: 'integer', min: 0, max: 1000, default: 0 },
      /*
       * Whether this line decremented a shelf when the order was created.
       * Recorded rather than recomputed: an untracked product takes no stock,
       * and `trackInventory` can be switched on afterwards — so asking the
       * catalogue at release time could hand back stock that was never taken.
       */
      { key: 'stockTaken', type: 'boolean', default: false },
    ],
    indexes: [
      { key: 'idx_order', type: 'key', attributes: ['orderId'], orders: ['ASC'] },
      { key: 'idx_order_line', type: 'key', attributes: ['orderId', 'lineNumber'], orders: ['ASC', 'ASC'] },
      { key: 'idx_order_number', type: 'key', attributes: ['orderNumber'], orders: ['ASC'] },
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
    ],
  },

  {
    id: 'pickup_slots',
    name: 'Pickup Slots',
    group: 'orders',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'date', type: 'datetime', required: true },
      { key: 'startTime', type: 'varchar', size: 8, required: true },
      { key: 'endTime', type: 'varchar', size: 8, required: true },
      { key: 'label', type: 'varchar', size: 64, required: true },
      { key: 'capacity', type: 'integer', min: 0, max: 1000, default: 10 },
      { key: 'bookedCount', type: 'integer', min: 0, max: 1000, default: 0 },
      { key: 'isActive', type: 'boolean', default: true },
    ],
    indexes: [
      { key: 'idx_date_active', type: 'key', attributes: ['date', 'isActive'], orders: ['ASC', 'ASC'] },
      { key: 'idx_date', type: 'key', attributes: ['date'], orders: ['ASC'] },
    ],
  },
]

/* ========================================================================== */
/*  Customers                                                                 */
/* ========================================================================== */

const CUSTOMER_TABLES = [
  {
    id: 'customer_profiles',
    name: 'Customer Profiles',
    group: 'customers',
    permissions: P.OWNER_MANAGED,
    rowSecurity: true,
    columns: [
      { key: 'userId', type: 'varchar', size: 64, required: true },
      { key: 'firstName', type: 'varchar', size: 100, required: true },
      // Optional: mononyms are real, and requiring a surname to buy a brownie
      // turns customers away. See `splitName` in features/auth/types.ts.
      { key: 'lastName', type: 'varchar', size: 100 },
      { key: 'email', type: 'email', required: true },
      { key: 'phone', type: 'varchar', size: 32 },
      { key: 'marketingOptIn', type: 'boolean', default: false },
      { key: 'stripeCustomerId', type: 'varchar', size: 64 },
      { key: 'adminNote', type: 'text' },
    ],
    indexes: [
      { key: 'idx_user', type: 'unique', attributes: ['userId'], orders: ['ASC'] },
      { key: 'idx_email', type: 'key', attributes: ['email'], orders: ['ASC'] },
    ],
  },

  {
    id: 'addresses',
    name: 'Addresses',
    group: 'customers',
    permissions: P.OWNER_MANAGED,
    rowSecurity: true,
    columns: [
      { key: 'userId', type: 'varchar', size: 64, required: true },
      { key: 'label', type: 'varchar', size: 64 },
      { key: 'line1', type: 'varchar', size: 200, required: true },
      { key: 'line2', type: 'varchar', size: 200 },
      { key: 'city', type: 'varchar', size: 100, required: true },
      { key: 'province', type: 'varchar', size: 100, required: true },
      { key: 'postalCode', type: 'varchar', size: 20, required: true },
      { key: 'country', type: 'varchar', size: 2, default: 'CA' },
      { key: 'isDefault', type: 'boolean', default: false },
    ],
    indexes: [{ key: 'idx_user', type: 'key', attributes: ['userId'], orders: ['ASC'] }],
  },
]

/* ========================================================================== */
/*  Content and settings                                                      */
/* ========================================================================== */

const CONTENT_TABLES = [
  {
    id: 'testimonials',
    name: 'Testimonials',
    group: 'content',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'authorName', type: 'varchar', size: 100, required: true },
      { key: 'quote', type: 'text', required: true },
      { key: 'rating', type: 'integer', min: 1, max: 5, default: 5 },
      { key: 'location', type: 'varchar', size: 100 },
      // Defaults to false: a review is not published until someone publishes it.
      { key: 'isPublished', type: 'boolean', default: false },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_published_sort', type: 'key', attributes: ['isPublished', 'sortOrder'], orders: ['ASC', 'ASC'] },
    ],
  },

  {
    id: 'content_blocks',
    name: 'Content Blocks',
    group: 'content',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'key', type: 'varchar', size: 100, required: true },
      // JSON payload, validated per key with zod on read. TEXT, not varchar.
      { key: 'payload', type: 'text', required: true },
      { key: 'isPublished', type: 'boolean', default: true },
      { key: 'updatedBy', type: 'varchar', size: 64 },
    ],
    indexes: [{ key: 'idx_key', type: 'unique', attributes: ['key'], orders: ['ASC'] }],
  },

  {
    id: 'pages',
    name: 'Pages',
    group: 'content',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'slug', type: 'varchar', size: 100, required: true },
      { key: 'title', type: 'varchar', size: 200, required: true },
      { key: 'body', type: 'text', required: true },
      { key: 'seoTitle', type: 'varchar', size: 200 },
      { key: 'seoDescription', type: 'varchar', size: 300 },
      { key: 'isPublished', type: 'boolean', default: true },
    ],
    indexes: [{ key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] }],
  },

  {
    id: 'site_settings',
    name: 'Site Settings',
    group: 'content',
    permissions: P.PUBLIC_READ_ADMIN_WRITE,
    // A single row, created manually with the row ID `default`.
    columns: [
      { key: 'businessName', type: 'varchar', size: 120 },
      { key: 'pickupAddress', type: 'varchar', size: 300, required: true },
      { key: 'pickupCity', type: 'varchar', size: 100 },
      { key: 'pickupProvince', type: 'varchar', size: 100 },
      { key: 'pickupPostalCode', type: 'varchar', size: 20 },
      { key: 'openingHours', type: 'text' },
      { key: 'contactEmail', type: 'email', required: true },
      { key: 'contactPhone', type: 'varchar', size: 32 },
      { key: 'pickupFeeCents', type: 'integer', min: 0, max: 10000000, default: 0 },
      // Basis points: 1300 = 13%. Stays 0 while prices are tax-inclusive.
      { key: 'taxRateBps', type: 'integer', min: 0, max: 10000, default: 0 },
      { key: 'currency', type: 'varchar', size: 3, default: 'CAD' },
      { key: 'orderLeadTimeHours', type: 'integer', min: 0, max: 8760, default: 48 },
      { key: 'announcementText', type: 'varchar', size: 300 },
      { key: 'announcementEnabled', type: 'boolean', default: false },
      { key: 'instagramUrl', type: 'url' },
      { key: 'facebookUrl', type: 'url' },
      { key: 'tiktokUrl', type: 'url' },
      { key: 'youtubeUrl', type: 'url' },
    ],
    indexes: [],
  },

  {
    id: 'contact_messages',
    name: 'Contact Messages',
    group: 'content',
    permissions: P.PUBLIC_CREATE_ADMIN_READ,
    columns: [
      { key: 'name', type: 'varchar', size: 120, required: true },
      { key: 'email', type: 'email', required: true },
      { key: 'phone', type: 'varchar', size: 32 },
      { key: 'subject', type: 'varchar', size: 200 },
      { key: 'message', type: 'text', required: true },
      { key: 'status', type: 'enum', elements: ['new', 'read', 'replied', 'archived'], default: 'new' },
      { key: 'source', type: 'varchar', size: 64, default: 'contact_form' },
    ],
    indexes: [{ key: 'idx_status', type: 'key', attributes: ['status'], orders: ['ASC'] }],
  },

  {
    id: 'webhook_events',
    name: 'Webhook Events',
    group: 'system',
    /*
     * Server-only. This table is what makes the Stripe webhook idempotent:
     * the row id is derived from the Stripe event id, and `createRow` with an
     * explicit id is exclusive, so the second delivery of an event loses the
     * race and does no work. Stripe retries on any non-2xx and can deliver the
     * same event more than once even when it does not, so this is not an edge
     * case — it is the normal path.
     */
    permissions: P.SERVER_ONLY,
    columns: [
      { key: 'eventId', type: 'varchar', size: 255, required: true },
      { key: 'type', type: 'varchar', size: 100, required: true },
      { key: 'orderId', type: 'varchar', size: 64 },
      { key: 'status', type: 'enum', elements: ['processing', 'done'], default: 'processing' },
      { key: 'receivedAt', type: 'datetime' },
      { key: 'note', type: 'varchar', size: 500 },
    ],
    indexes: [
      { key: 'idx_event', type: 'unique', attributes: ['eventId'], orders: ['ASC'] },
      { key: 'idx_order', type: 'key', attributes: ['orderId'], orders: ['ASC'] },
    ],
  },

  {
    id: 'counters',
    name: 'Counters',
    group: 'system',
    // No permissions at all. Only the server API key touches this, which is
    // what keeps order numbers sequential and untamperable.
    permissions: P.SERVER_ONLY,
    columns: [
      { key: 'key', type: 'varchar', size: 64, required: true },
      { key: 'value', type: 'integer', min: 0, max: 100000000, default: 0 },
    ],
    indexes: [{ key: 'idx_key', type: 'unique', attributes: ['key'], orders: ['ASC'] }],
  },
]

/** Every table, in creation order. */
export const ALL_TABLES = [
  ...CATALOG_TABLES,
  ...ORDER_TABLES,
  ...CUSTOMER_TABLES,
  ...CONTENT_TABLES,
]

/** Kept for callers that only want the catalogue. */
export const CATALOG_TABLE_IDS = CATALOG_TABLES.map((table) => table.id)

/* ========================================================================== */
/*  Storage                                                                   */
/* ========================================================================== */

/**
 * One bucket for every file the site stores.
 *
 * The Appwrite Cloud free plan allows a single bucket per project, so product
 * photography, editorial imagery and brand assets all live here together.
 * Nothing is lost by this: buckets are not folders, and every file is already
 * addressed by id from a database row, so the only things a second bucket would
 * have bought are per-role size caps and extension lists. Those are merged into
 * the widest of the three below.
 *
 * Roles are distinguished by a file-id prefix instead — see MEDIA_FILE_PREFIXES.
 *
 * `compression` is `none` deliberately: every allowed extension is an already
 * compressed image format, so gzip would spend CPU to make the file slightly
 * larger.
 */
export const MEDIA_BUCKET = {
  id: 'bakehouse-media',
  name: 'Bakehouse Media',
  /** 10 MB — enough for a large source photo before Appwrite's preview resizing. */
  maximumFileSize: 10_000_000,
  allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'svg', 'ico'],
  /** Bucket-level permissions apply to every file; no per-file overrides. */
  fileSecurity: false,
  encryption: true,
  antivirus: true,
  compression: 'none',
}

/**
 * Bucket ids from the earlier three-bucket plan.
 *
 * Kept so the setup script can recognise a project provisioned against the old
 * guide and say something useful instead of failing on the plan's bucket limit.
 */
export const LEGACY_BUCKET_IDS = ['product-images', 'content-images', 'brand-assets']

/**
 * File-id prefixes that keep the single bucket legible.
 *
 * An Appwrite file id is at most 36 characters of `a-z A-Z 0-9 . - _` and may
 * not begin with a special character, so a short prefix plus a slug fits
 * comfortably: `prod-kunafa-pistachio-cheesecake-1`.
 */
export const MEDIA_FILE_PREFIXES = {
  product: 'prod',
  content: 'cont',
  brand: 'brand',
}
