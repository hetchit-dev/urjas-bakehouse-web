/**
 * The catalogue schema, as data.
 *
 * One declarative description of the six catalogue tables, used by
 * `setupCatalog.mjs` to provision them. Keeping it as data rather than a
 * sequence of API calls means the file can be read as documentation, diffed in
 * review, and compared against docs/APPWRITE_SETUP.md §5.
 *
 * Column types map onto Appwrite's: string(size), integer(min,max), boolean,
 * enum(elements), datetime. `array: true` makes it a list.
 *
 * Appwrite rule: a column cannot be both required and have a default. Where
 * both would apply, the column is optional with a default.
 */

export const DATABASE_ID = 'bakehouse'

/** Weights the bakehouse can produce, in grams. Mirrors CAKE_WEIGHTS_GRAMS. */
export const CAKE_WEIGHTS_GRAMS = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000]

const PUBLIC_READ_ADMIN_WRITE = 'public_read_admin_write'

export const CATALOG_TABLES = [
  {
    id: 'categories',
    name: 'Categories',
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'string', size: 128, required: true },
      { key: 'slug', type: 'string', size: 128, required: true },
      { key: 'description', type: 'string', size: 500 },
      { key: 'imageFileId', type: 'string', size: 64 },
      { key: 'imageAlt', type: 'string', size: 300 },
      { key: 'sortOrder', type: 'integer', min: 0, max: 9999, default: 0 },
      { key: 'isActive', type: 'boolean', default: true },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      {
        key: 'idx_active_sort',
        type: 'key',
        attributes: ['isActive', 'sortOrder'],
        orders: ['ASC', 'ASC'],
      },
    ],
  },

  {
    id: 'products',
    name: 'Products',
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'string', size: 200, required: true },
      { key: 'slug', type: 'string', size: 200, required: true },
      { key: 'shortDescription', type: 'string', size: 300 },
      { key: 'description', type: 'string', size: 5000 },
      { key: 'categoryId', type: 'string', size: 64, required: true },
      // Denormalised so a product grid needs no second query per card.
      { key: 'categoryName', type: 'string', size: 128 },
      { key: 'categorySlug', type: 'string', size: 128 },
      { key: 'type', type: 'enum', elements: ['standard', 'cake'], default: 'standard' },
      // All money is integer cents. Max is $100,000.
      { key: 'basePriceCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'compareAtPriceCents', type: 'integer', min: 0, max: 10000000 },
      { key: 'currency', type: 'string', size: 3, default: 'CAD' },
      { key: 'sku', type: 'string', size: 64 },
      { key: 'stock', type: 'integer', min: 0, max: 100000, default: 0 },
      { key: 'lowStockThreshold', type: 'integer', min: 0, max: 100000, default: 5 },
      { key: 'trackInventory', type: 'boolean', default: true },
      { key: 'badges', type: 'string', size: 32, array: true },
      { key: 'dietaryTags', type: 'string', size: 32, array: true },
      { key: 'ingredients', type: 'string', size: 2000 },
      { key: 'allergens', type: 'string', size: 1000 },
      { key: 'storageInfo', type: 'string', size: 1000 },
      { key: 'pickupInfo', type: 'string', size: 1000 },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'isFeatured', type: 'boolean', default: false },
      { key: 'isBestSeller', type: 'boolean', default: false },
      { key: 'sortOrder', type: 'integer', min: 0, max: 9999, default: 0 },
      { key: 'seoTitle', type: 'string', size: 200 },
      { key: 'seoDescription', type: 'string', size: 300 },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      {
        key: 'idx_category_active',
        type: 'key',
        attributes: ['categoryId', 'isActive'],
        orders: ['ASC', 'ASC'],
      },
      {
        key: 'idx_active_sort',
        type: 'key',
        attributes: ['isActive', 'sortOrder'],
        orders: ['ASC', 'ASC'],
      },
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
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'string', size: 64, required: true },
      { key: 'fileId', type: 'string', size: 64, required: true },
      // Required: an image with no description is unusable to a screen reader.
      { key: 'alt', type: 'string', size: 300, required: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
      { key: 'isPrimary', type: 'boolean', default: false },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      {
        key: 'idx_product_sort',
        type: 'key',
        attributes: ['productId', 'sortOrder'],
        orders: ['ASC', 'ASC'],
      },
      {
        key: 'idx_product_primary',
        type: 'key',
        attributes: ['productId', 'isPrimary'],
        orders: ['ASC', 'ASC'],
      },
    ],
  },

  {
    id: 'cake_flavours',
    name: 'Cake Flavours',
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'name', type: 'string', size: 64, required: true },
      { key: 'slug', type: 'string', size: 64, required: true },
      { key: 'description', type: 'string', size: 300 },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_slug', type: 'unique', attributes: ['slug'], orders: ['ASC'] },
      {
        key: 'idx_active_sort',
        type: 'key',
        attributes: ['isActive', 'sortOrder'],
        orders: ['ASC', 'ASC'],
      },
    ],
  },

  {
    id: 'product_flavours',
    name: 'Product Flavours',
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'string', size: 64, required: true },
      { key: 'flavourId', type: 'string', size: 64, required: true },
      // May be negative, so a flavour can be offered at a discount.
      { key: 'priceDeltaCents', type: 'integer', min: -10000000, max: 10000000, default: 0 },
      { key: 'isDefault', type: 'boolean', default: false },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      { key: 'idx_flavour', type: 'key', attributes: ['flavourId'], orders: ['ASC'] },
      // Not unique: Appwrite unique indexes collide across empty values, and the
      // pairing is kept unique by the admin form instead.
      {
        key: 'idx_product_flavour',
        type: 'key',
        attributes: ['productId', 'flavourId'],
        orders: ['ASC', 'ASC'],
      },
      {
        key: 'idx_product_sort',
        type: 'key',
        attributes: ['productId', 'sortOrder'],
        orders: ['ASC', 'ASC'],
      },
    ],
  },

  {
    id: 'product_variants',
    name: 'Product Variants',
    permissions: PUBLIC_READ_ADMIN_WRITE,
    columns: [
      { key: 'productId', type: 'string', size: 64, required: true },
      /*
       * An enum, not a free integer: the bakehouse produces eight tins, so an
       * arbitrary 1,750g cake is a data-entry mistake, not a product. A cake
       * supports a weight only by having a row here — which is how each cake
       * chooses its own subset.
       */
      {
        key: 'weightGrams',
        type: 'enum',
        elements: CAKE_WEIGHTS_GRAMS.map(String),
        required: true,
      },
      // Independent per weight. Never derived from another tier.
      { key: 'priceCents', type: 'integer', min: 0, max: 10000000, required: true },
      { key: 'sku', type: 'string', size: 64 },
      { key: 'stock', type: 'integer', min: 0, max: 100000, default: 0 },
      { key: 'isActive', type: 'boolean', default: true },
      { key: 'sortOrder', type: 'integer', min: 0, max: 999, default: 0 },
    ],
    indexes: [
      { key: 'idx_product', type: 'key', attributes: ['productId'], orders: ['ASC'] },
      {
        key: 'idx_product_weight',
        type: 'key',
        attributes: ['productId', 'weightGrams'],
        orders: ['ASC', 'ASC'],
      },
      {
        key: 'idx_product_active',
        type: 'key',
        attributes: ['productId', 'isActive'],
        orders: ['ASC', 'ASC'],
      },
      { key: 'idx_sku', type: 'key', attributes: ['sku'], orders: ['ASC'] },
    ],
  },
]
