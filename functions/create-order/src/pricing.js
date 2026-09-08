/**
 * What the basket actually costs.
 *
 * This module is pure: catalogue rows and requested lines in, priced lines and
 * totals out. No network, no clock, no writes — which is what makes it
 * testable without a database and safe to call from both the quote route and
 * the create route, so a customer cannot be quoted one number and charged
 * another.
 *
 * ## The client's numbers are not inputs
 *
 * Nothing here reads a price, a name or a total from the request. A line
 * contributes exactly three things: which product, which options, how many.
 * Everything else is looked up. That is the whole point of the endpoint — see
 * docs/IMPLEMENTATION_PLAN.md §12.
 *
 * ## A rejected line is not an error
 *
 * A cake that sold out between adding it and paying is an ordinary thing that
 * happens. Those lines come back in `rejected`, each with a reason a customer
 * can read, and the caller decides what to do: the quote route shows the
 * difference, the create route refuses the whole order rather than quietly
 * shipping a smaller one.
 */

/** Reasons a line could not be priced. The browser branches on these. */
export const REJECTION = {
  productMissing: 'product_missing',
  productUnavailable: 'product_unavailable',
  variantRequired: 'variant_required',
  variantMissing: 'variant_missing',
  variantUnavailable: 'variant_unavailable',
  flavourRequired: 'flavour_required',
  flavourMissing: 'flavour_missing',
  flavourUnavailable: 'flavour_unavailable',
  messageNotAllowed: 'message_not_allowed',
  messageTooLong: 'message_too_long',
  outOfStock: 'out_of_stock',
  insufficientStock: 'insufficient_stock',
}

/* -------------------------------------------------------------------------- */
/*  Column readers                                                            */
/* -------------------------------------------------------------------------- */

/*
 * Appwrite returns `null` — not the column default — for any optional column a
 * row never wrote. Reading these through helpers rather than with `??` at every
 * call site is what stops a product saved before a column existed from pricing
 * as `NaN`. The defaults match `src/features/products/schemas.ts`, so the
 * server and the storefront agree about a half-filled row.
 */
const int = (value, fallback) => (Number.isInteger(value) ? value : fallback)
const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback)
const text = (value) => (typeof value === 'string' && value.length > 0 ? value : undefined)

/** `weightGrams` is an Appwrite enum, so it arrives as `"1000"`, not `1000`. */
const weightOf = (variant) => Number(variant.weightGrams)

/** `500` → `"500g"`, `1500` → `"1.5kg"`. Mirrors `formatWeight` on the storefront. */
export function formatWeight(grams) {
  return grams < 1000 ? `${String(grams)}g` : `${String(grams / 1000)}kg`
}

/* -------------------------------------------------------------------------- */
/*  Resolving one line                                                        */
/* -------------------------------------------------------------------------- */

const reject = (line, reason, message, extra = {}) => ({
  ok: false,
  clientLineId: line.clientLineId,
  productId: line.productId,
  reason,
  message,
  ...extra,
})

function resolveStandard(line, product) {
  const name = product.name

  return {
    ok: true,
    snapshot: {
      type: 'standard',
      productName: name,
      productSlug: text(product.slug),
      sku: text(product.sku),
      unitPriceCents: Math.max(0, int(product.basePriceCents, 0)),
    },
    stock: {
      tracked: bool(product.trackInventory, true),
      table: 'products',
      rowId: product.$id,
      available: int(product.stock, 0),
      label: name,
    },
  }
}

function resolveCake(line, product, catalogue) {
  const name = product.name
  const links = catalogue.flavourLinksByProduct.get(product.$id) ?? []
  const activeLinks = links.filter((link) => bool(link.isActive, true))

  if (line.variantId === undefined) {
    return reject(line, REJECTION.variantRequired, `Choose a size for ${name}.`)
  }

  const variant = catalogue.variants.get(line.variantId)
  // Belonging is checked as well as existence: a variant id from another cake
  // would otherwise price this one at that cake's weight.
  if (variant === undefined || variant.productId !== product.$id) {
    return reject(
      line,
      REJECTION.variantMissing,
      `That size of ${name} is no longer offered. Please choose another.`,
    )
  }
  if (!bool(variant.isActive, true)) {
    return reject(
      line,
      REJECTION.variantUnavailable,
      `${formatWeight(weightOf(variant))} of ${name} is not available at the moment.`,
    )
  }

  let link
  if (activeLinks.length > 0) {
    if (line.flavourId === undefined) {
      return reject(line, REJECTION.flavourRequired, `Choose a flavour for ${name}.`)
    }
    link = links.find(
      (candidate) => candidate.flavourId === line.flavourId && candidate.productId === product.$id,
    )
    if (link === undefined) {
      return reject(
        line,
        REJECTION.flavourMissing,
        `That flavour of ${name} is no longer offered. Please choose another.`,
      )
    }
    if (!bool(link.isActive, true)) {
      return reject(
        line,
        REJECTION.flavourUnavailable,
        `That flavour of ${name} is not available at the moment.`,
      )
    }
  }

  const flavour = link === undefined ? undefined : catalogue.flavours.get(link.flavourId)
  const grams = weightOf(variant)

  /*
   * The one place a cake's unit price is **decided**. The storefront has its
   * own copy of this rule in `calculateCakeLinePriceCents`
   * (`src/features/products/schemas.ts`) for display; this one is the money.
   * Both are `variant.priceCents + flavourDelta`, clamped at zero — a
   * promotional negative surcharge larger than the base must not produce a
   * refund-shaped line. See docs/IMPLEMENTATION_PLAN.md §11.
   */
  const unitPriceCents = Math.max(
    0,
    int(variant.priceCents, 0) + (link === undefined ? 0 : int(link.priceDeltaCents, 0)),
  )

  return {
    ok: true,
    snapshot: {
      type: 'cake',
      productName: name,
      productSlug: text(product.slug),
      sku: text(variant.sku) ?? text(product.sku),
      unitPriceCents,
      variantId: variant.$id,
      variantLabel: formatWeight(grams),
      weightGrams: grams,
      ...(link === undefined
        ? {}
        : {
            flavourId: link.flavourId,
            flavourLabel: flavour?.name ?? 'Flavour',
          }),
    },
    stock: {
      tracked: bool(product.trackInventory, true),
      table: 'product_variants',
      rowId: variant.$id,
      available: int(variant.stock, 0),
      label: `${formatWeight(grams)} of ${name}`,
    },
  }
}

function resolveMessage(line, product) {
  if (line.message === undefined) return { ok: true }

  if (!bool(product.allowsMessage, false)) {
    return reject(
      line,
      REJECTION.messageNotAllowed,
      `${product.name} cannot carry a written message.`,
    )
  }

  const limit = int(product.messageMaxLength, 40)
  if (line.message.length > limit) {
    return reject(
      line,
      REJECTION.messageTooLong,
      `A message on ${product.name} can be up to ${String(limit)} characters. Yours is ${String(line.message.length)}.`,
    )
  }

  return { ok: true }
}

/* -------------------------------------------------------------------------- */
/*  Pricing the basket                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Prices every line, then checks stock across the basket as a whole.
 *
 * The two passes matter. "Happy Birthday Sam" and "Happy Birthday Priya" on the
 * same 1 kg cake are two lines, but they draw on one shelf — checking each line
 * against stock on its own would let a basket of five ones pass a stock of one.
 */
export function priceBasket({ lines, catalogue, settings }) {
  const priced = []
  const rejected = []

  for (const line of lines) {
    const product = catalogue.products.get(line.productId)

    if (product === undefined) {
      rejected.push(
        reject(
          line,
          REJECTION.productMissing,
          'One of the items in your basket is no longer in the shop.',
        ),
      )
      continue
    }

    if (!bool(product.isActive, true)) {
      rejected.push(
        reject(line, REJECTION.productUnavailable, `We are not selling ${product.name} right now.`),
      )
      continue
    }

    const messageCheck = resolveMessage(line, product)
    if (!messageCheck.ok) {
      rejected.push(messageCheck)
      continue
    }

    const resolved =
      product.type === 'cake'
        ? resolveCake(line, product, catalogue)
        : resolveStandard(line, product)

    if (!resolved.ok) {
      rejected.push(resolved)
      continue
    }

    const image = catalogue.primaryImage.get(product.$id)

    priced.push({
      clientLineId: line.clientLineId,
      productId: product.$id,
      quantity: line.quantity,
      lineTotalCents: resolved.snapshot.unitPriceCents * line.quantity,
      ...resolved.snapshot,
      ...(line.message === undefined ? {} : { message: line.message }),
      ...(image === undefined ? {} : { imageFileId: image.fileId }),
      stock: resolved.stock,
    })
  }

  /* Second pass: everything drawing on the same shelf, added up. */
  const demand = new Map()
  for (const line of priced) {
    if (!line.stock.tracked) continue
    const key = `${line.stock.table}:${line.stock.rowId}`
    demand.set(key, (demand.get(key) ?? 0) + line.quantity)
  }

  const short = new Set()
  for (const line of priced) {
    if (!line.stock.tracked) continue
    const key = `${line.stock.table}:${line.stock.rowId}`
    if (demand.get(key) > line.stock.available) short.add(key)
  }

  const available = []
  for (const line of priced) {
    const key = `${line.stock.table}:${line.stock.rowId}`
    if (!line.stock.tracked || !short.has(key)) {
      available.push(line)
      continue
    }

    const count = line.stock.available
    rejected.push({
      ok: false,
      clientLineId: line.clientLineId,
      productId: line.productId,
      reason: count === 0 ? REJECTION.outOfStock : REJECTION.insufficientStock,
      message:
        count === 0
          ? `${line.stock.label} has sold out.`
          : `We have ${String(count)} of ${line.stock.label} left.`,
      available: count,
    })
  }

  /* Reservations, deduplicated: one decrement per shelf, not one per line. */
  const reservations = []
  for (const [key, quantity] of demand) {
    if (short.has(key)) continue
    const [table, rowId] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
    reservations.push({ table, rowId, quantity })
  }

  const subtotalCents = available.reduce((sum, line) => sum + line.lineTotalCents, 0)
  const itemCount = available.reduce((sum, line) => sum + line.quantity, 0)

  /*
   * The pickup fee is charged once per order, not per line, and only when
   * there is something to collect. Tax is zero while prices are tax-inclusive;
   * `taxRateBps` is read anyway so switching to itemised HST is a settings
   * change rather than a deployment.
   */
  const pickupFeeCents = available.length === 0 ? 0 : settings.pickupFeeCents
  const taxCents = Math.round(((subtotalCents + pickupFeeCents) * settings.taxRateBps) / 10_000)
  const discountCents = 0
  const totalCents = Math.max(0, subtotalCents + pickupFeeCents + taxCents - discountCents)

  return {
    /*
     * `stock` was scaffolding for the two passes above and does not belong on a
     * priced line. One bit of it survives: whether this line will actually
     * decrement a shelf. That has to be written onto the order item, because
     * releasing a reservation later must give back exactly what was taken —
     * and `trackInventory` can be switched on between the two moments.
     */
    lines: available.map(({ stock, ...line }) => ({ ...line, stockTracked: stock.tracked })),
    rejected,
    reservations,
    totals: {
      subtotalCents,
      pickupFeeCents,
      taxCents,
      discountCents,
      totalCents,
      itemCount,
      currency: settings.currency,
    },
  }
}
