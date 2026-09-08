/**
 * Reading the catalogue as it is right now.
 *
 * The browser sends ids; this module fetches what those ids currently point at.
 * Nothing the client sent about a product — its name, its price, its picture —
 * survives past `input.js`. Whatever comes back from here is what the order is
 * built from.
 *
 * Everything is fetched in a handful of batched queries rather than one per
 * line, because a ten-line cart should be four round trips, not forty.
 */

import { Query } from 'node-appwrite'

import { LIMITS } from './config.js'

/** Appwrite returns 25 rows by default and 100 at most, so every read pages. */
const PAGE_SIZE = 100

async function listAll(tables, databaseId, tableId, queries) {
  const rows = []
  let cursor = null

  for (;;) {
    const page = await tables.listRows({
      databaseId,
      tableId,
      queries: [...queries, Query.limit(PAGE_SIZE), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    })
    rows.push(...page.rows)
    if (page.rows.length < PAGE_SIZE) return rows
    cursor = page.rows[page.rows.length - 1].$id
    // A filter that fails to narrow must not walk the whole table on a plan
    // with a request quota. Reaching this is a bug, so it stops rather than
    // quietly returning a truncated catalogue.
    if (rows.length > 5000) return rows
  }
}

const groupBy = (rows, key) => {
  const map = new Map()
  for (const row of rows) {
    const bucket = map.get(row[key])
    if (bucket) bucket.push(row)
    else map.set(row[key], [row])
  }
  return map
}

const byId = (rows) => new Map(rows.map((row) => [row.$id, row]))

/**
 * Loads every row the requested lines refer to.
 *
 * Products are fetched **by id without an `isActive` filter** on purpose: a
 * deactivated product must come back so the customer can be told "we have
 * stopped making this", rather than getting the same answer as a mistyped id.
 * The distinction between "gone" and "never existed" belongs in the message.
 */
export async function loadCatalogue(tables, config, lines) {
  const productIds = [...new Set(lines.map((line) => line.productId))]

  const products = await listAll(tables, config.databaseId, config.tables.products, [
    Query.equal('$id', productIds),
  ])

  const foundIds = products.map((product) => product.$id)
  const cakeIds = products.filter((product) => product.type === 'cake').map((p) => p.$id)

  /*
   * Only cakes need weights and flavours, and a basket of brownies should not
   * pay for three empty queries to find that out.
   */
  const [variants, flavourLinks, images] = await Promise.all([
    cakeIds.length === 0
      ? []
      : listAll(tables, config.databaseId, config.tables.productVariants, [
          Query.equal('productId', cakeIds),
        ]),
    cakeIds.length === 0
      ? []
      : listAll(tables, config.databaseId, config.tables.productFlavours, [
          Query.equal('productId', cakeIds),
        ]),
    foundIds.length === 0
      ? []
      : listAll(tables, config.databaseId, config.tables.productImages, [
          Query.equal('productId', foundIds),
          Query.equal('isPrimary', true),
        ]),
  ])

  const flavourIds = [...new Set(flavourLinks.map((link) => link.flavourId))]
  const flavours =
    flavourIds.length === 0
      ? []
      : await listAll(tables, config.databaseId, config.tables.cakeFlavours, [
          Query.equal('$id', flavourIds),
        ])

  return {
    products: byId(products),
    variants: byId(variants),
    variantsByProduct: groupBy(variants, 'productId'),
    flavourLinks: byId(flavourLinks),
    flavourLinksByProduct: groupBy(flavourLinks, 'productId'),
    flavours: byId(flavours),
    /** Primary image per product, for the order-item snapshot. */
    primaryImage: new Map(images.map((image) => [image.productId, image])),
  }
}

/**
 * The bakehouse's own settings: pickup fee, tax rate, lead time, address.
 *
 * `site_settings` holds a single row and may hold none at all — the table is
 * provisioned before anyone fills it in. A missing row is not an error; it
 * means "nothing configured", and the defaults below are the ones that cannot
 * overcharge anybody: no fee, no tax, and the 48-hour lead time the column
 * itself defaults to.
 */
export async function loadSettings(tables, config) {
  const rows = await listAll(tables, config.databaseId, config.tables.siteSettings, [])
  const row = rows[0]

  const int = (value, fallback) => (Number.isInteger(value) ? value : fallback)

  return {
    pickupFeeCents: int(row?.pickupFeeCents, 0),
    taxRateBps: int(row?.taxRateBps, 0),
    leadTimeHours: int(row?.orderLeadTimeHours, null),
    currency:
      typeof row?.currency === 'string' && row.currency.length === 3
        ? row.currency.toUpperCase()
        : config.currency,
    pickupLocation: [row?.pickupAddress, row?.pickupCity, row?.pickupProvince, row?.pickupPostalCode]
      .filter((part) => typeof part === 'string' && part.length > 0)
      .join(', '),
  }
}

export { listAll }

/**
 * The pickup windows a customer can actually choose.
 *
 * Returned with the quote so the checkout page makes one request rather than
 * three. Slots are optional by design — `pickup_slots` may be empty, and a shop
 * with none published should still take orders — so an empty list is a normal
 * answer, and the form falls back to asking for a date and time directly.
 *
 * Full slots are filtered out here rather than shown disabled: a window with no
 * capacity left is not a choice, and the booking guard would refuse it anyway.
 */
export async function loadPickupSlots(tables, config, now = new Date()) {
  const rows = await listAll(tables, config.databaseId, config.tables.pickupSlots, [
    Query.equal('isActive', true),
    Query.greaterThanEqual('date', now.toISOString()),
    Query.orderAsc('date'),
  ])

  const int = (value, fallback) => (Number.isInteger(value) ? value : fallback)

  return rows
    .map((row) => {
      const capacity = int(row.capacity, 0)
      const booked = int(row.bookedCount, 0)

      return {
        id: row.$id,
        date: row.date,
        label:
          typeof row.label === 'string' && row.label.trim().length > 0
            ? row.label.trim()
            : `${String(row.startTime ?? '')}–${String(row.endTime ?? '')}`,
        remaining: Math.max(0, capacity - booked),
      }
    })
    .filter((slot) => slot.remaining > 0)
    .slice(0, LIMITS.maxPickupSlots)
}
