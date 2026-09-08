/**
 * Request validation.
 *
 * Hand-written rather than schema-library-driven, deliberately: this function
 * is a cold-starting serverless process whose whole job is one request shape,
 * and the failure messages it needs are specific enough ("Choose a weight for
 * Kunafa Cheesecake") that a generic validator's output would have to be
 * rewritten anyway. Adding a dependency to produce worse messages is a poor
 * trade.
 *
 * ## What the client is allowed to send
 *
 * Identifiers, quantities and its own contact details. **Not prices, not
 * names, not totals.** Anything price-shaped in the body is ignored rather
 * than rejected — a stale client that still sends `unitPriceCents` should
 * check out correctly, not fail — but it has no effect whatsoever: the
 * catalogue decides what things cost. See `pricing.js`.
 */

import { LIMITS } from './config.js'
import { badRequest } from './http.js'

class FieldErrors {
  constructor() {
    this.fields = {}
  }

  add(path, message) {
    this.fields[path] ??= message
  }

  get empty() {
    return Object.keys(this.fields).length === 0
  }
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readString(source, key, path, errors, { required = false, min = 1, max = 255 } = {}) {
  const raw = source[key]
  if (raw === undefined || raw === null || raw === '') {
    if (required) errors.add(path, 'This is required.')
    return undefined
  }
  if (typeof raw !== 'string') {
    errors.add(path, 'This must be text.')
    return undefined
  }
  const value = raw.trim().replace(/\s+/g, ' ')
  if (value.length < min) {
    errors.add(path, 'This is required.')
    return undefined
  }
  if (value.length > max) {
    errors.add(path, `Please keep this to ${String(max)} characters or fewer.`)
    return undefined
  }
  return value
}

/** Appwrite row ids: up to 36 characters of `a-z A-Z 0-9 . - _`. */
function readId(source, key, path, errors, { required = false } = {}) {
  const value = readString(source, key, path, errors, { required, max: 64 })
  if (value === undefined) return undefined
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(value)) {
    errors.add(path, 'That reference is not valid.')
    return undefined
  }
  return value
}

/*
 * Deliberately permissive. An address is valid if a mail server accepts it, and
 * a regex that tries to decide otherwise rejects real people — the plus-addressed,
 * the apostrophed, the newly-TLD'd. This catches typing a name into the email
 * box; the Appwrite `email` column and the confirmation mail catch the rest.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/

/** One requested cart line, as the browser is allowed to describe it. */
function readLine(raw, index, errors) {
  const path = `lines[${String(index)}]`
  if (!isPlainObject(raw)) {
    errors.add(path, 'This line is not valid.')
    return undefined
  }

  const productId = readId(raw, 'productId', `${path}.productId`, errors, { required: true })
  const variantId = readId(raw, 'variantId', `${path}.variantId`, errors)
  const flavourId = readId(raw, 'flavourId', `${path}.flavourId`, errors)

  /*
   * The browser's own id for the line, echoed back untouched so it can match a
   * priced line or a rejection to the row on screen. It is a correlation
   * handle and nothing else — it is never stored and never trusted.
   */
  const clientLineId = readString(raw, 'lineId', `${path}.lineId`, errors, { max: 512 })

  const quantityRaw = raw.quantity
  let quantity
  if (!Number.isInteger(quantityRaw)) {
    errors.add(`${path}.quantity`, 'Choose how many you would like.')
  } else if (quantityRaw < 1) {
    errors.add(`${path}.quantity`, 'Choose at least one.')
  } else if (quantityRaw > LIMITS.maxQuantityPerLine) {
    errors.add(
      `${path}.quantity`,
      `We can take up to ${String(LIMITS.maxQuantityPerLine)} of one item per order. For more than that, please get in touch.`,
    )
  } else {
    quantity = quantityRaw
  }

  /*
   * Whitespace-collapsed but otherwise verbatim. Capitalisation is the
   * customer's choice — it is going to be piped onto a cake.
   */
  const message = readString(raw, 'message', `${path}.message`, errors, {
    max: LIMITS.maxMessageLength,
  })

  if (productId === undefined || quantity === undefined) return undefined

  return {
    clientLineId: clientLineId ?? `line-${String(index)}`,
    productId,
    quantity,
    ...(variantId === undefined ? {} : { variantId }),
    ...(flavourId === undefined ? {} : { flavourId }),
    ...(message === undefined ? {} : { message }),
  }
}

function readLines(body, errors) {
  const raw = body.lines
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.add('lines', 'Your basket is empty.')
    return []
  }
  if (raw.length > LIMITS.maxLines) {
    errors.add(
      'lines',
      `That is more separate items than we can take in one order. Please split it, or get in touch and we will sort it out.`,
    )
    return []
  }

  const lines = raw.map((line, index) => readLine(line, index, errors)).filter(Boolean)

  const total = lines.reduce((sum, line) => sum + line.quantity, 0)
  if (total > LIMITS.maxItemsPerOrder) {
    errors.add('lines', 'That is a larger order than we can take online. Please get in touch.')
  }

  return lines
}

function readPickup(body, errors, { required }) {
  const raw = body.pickup
  if (!isPlainObject(raw)) {
    if (required) errors.add('pickup.date', 'Choose when you would like to collect your order.')
    return undefined
  }

  const slotId = readId(raw, 'slotId', 'pickup.slotId', errors)
  const dateRaw = raw.date

  if (typeof dateRaw !== 'string' || dateRaw.trim().length === 0) {
    if (required) errors.add('pickup.date', 'Choose when you would like to collect your order.')
    return slotId === undefined ? undefined : { slotId }
  }

  const date = new Date(dateRaw)
  if (Number.isNaN(date.getTime())) {
    errors.add('pickup.date', 'That pickup date is not valid.')
    return undefined
  }

  return { date, ...(slotId === undefined ? {} : { slotId }) }
}

function readCustomer(body, errors) {
  const raw = isPlainObject(body.customer) ? body.customer : {}

  const firstName = readString(raw, 'firstName', 'customer.firstName', errors, {
    required: true,
    max: 100,
  })
  const lastName = readString(raw, 'lastName', 'customer.lastName', errors, { max: 100 })
  const email = readString(raw, 'email', 'customer.email', errors, { required: true, max: 320 })
  const phone = readString(raw, 'phone', 'customer.phone', errors, { required: true, max: 32 })

  if (email !== undefined && !EMAIL_PATTERN.test(email)) {
    errors.add('customer.email', 'That does not look like an email address.')
  }
  /*
   * Digits are counted rather than the format matched. Canadian numbers arrive
   * as +1 416 555 0134, (416) 555-0134 and 4165550134, all of which are the
   * same number and all of which a baker can ring.
   */
  if (phone !== undefined && (phone.replace(/\D/g, '').length < 7 || !/^[\d\s+()\-.]+$/.test(phone))) {
    errors.add('customer.phone', 'Please give a phone number we can reach you on.')
  }

  return {
    firstName,
    ...(lastName === undefined ? {} : { lastName }),
    email: email?.toLowerCase(),
    phone,
    marketingOptIn: body.customer?.marketingOptIn === true,
  }
}

/** `POST /checkout/quote` — prices a basket. Reads nothing else and writes nothing. */
export function parseQuoteRequest(body) {
  if (!isPlainObject(body)) throw badRequest('The request body was not valid JSON.')

  const errors = new FieldErrors()
  const lines = readLines(body, errors)
  const pickup = readPickup(body, errors, { required: false })

  if (!errors.empty) {
    throw badRequest('Some details need checking.', { fields: errors.fields })
  }

  return { lines, ...(pickup === undefined ? {} : { pickup }) }
}

/** `POST /checkout/order` — everything the quote needs, plus who and when. */
export function parseOrderRequest(body) {
  if (!isPlainObject(body)) throw badRequest('The request body was not valid JSON.')

  const errors = new FieldErrors()

  /*
   * Supplied by the browser and used to make a retried submission harmless.
   * It is a capability as much as an identifier: whoever presents it is handed
   * the order it created, so `orders.js` also checks that the requester is the
   * same customer before reusing one.
   */
  const idempotencyKey = readString(body, 'idempotencyKey', 'idempotencyKey', errors, {
    required: true,
    min: 8,
    max: 64,
  })
  if (idempotencyKey !== undefined && !/^[A-Za-z0-9._:-]{8,64}$/.test(idempotencyKey)) {
    errors.add('idempotencyKey', 'That request key is not valid.')
  }

  const customer = readCustomer(body, errors)
  const lines = readLines(body, errors)
  const pickup = readPickup(body, errors, { required: true })
  const note = readString(body, 'note', 'note', errors, { max: 1000 })

  /*
   * The set of values is fixed here; whether the chosen one is *available* is
   * decided in `main.js` from the server's own configuration. A browser asking
   * to pay by card when no Stripe key is set must be refused, not believed —
   * an order that claims to be paid through a provider nobody connected is
   * worse than one that never got placed.
   */
  const paymentMethod = body.paymentMethod ?? 'pay_at_pickup'
  if (paymentMethod !== 'pay_at_pickup' && paymentMethod !== 'stripe') {
    errors.add('paymentMethod', 'Choose how you would like to pay.')
  }

  if (!errors.empty) {
    throw badRequest('Some details need checking.', { fields: errors.fields })
  }

  return {
    idempotencyKey,
    customer,
    lines,
    pickup,
    paymentMethod,
    ...(note === undefined ? {} : { note }),
  }
}

/**
 * `POST /checkout/lookup` and `POST /checkout/pay` — naming one existing order.
 *
 * The token is the guest's read capability for that order (see `lookup.js`). It
 * is optional because a signed-in customer proves ownership with their session
 * instead; supplying neither simply means the order will not be found, which is
 * the same answer as naming one that does not exist.
 */
export function parseOrderReference(body) {
  if (!isPlainObject(body)) throw badRequest('The request body was not valid JSON.')

  const errors = new FieldErrors()
  const orderNumber = readString(body, 'orderNumber', 'orderNumber', errors, {
    required: true,
    max: 32,
  })
  const token = readString(body, 'token', 'token', errors, { max: 64 })

  if (orderNumber !== undefined && !/^[A-Za-z0-9-]{3,32}$/.test(orderNumber)) {
    errors.add('orderNumber', 'That order number is not valid.')
  }
  if (token !== undefined && !/^[a-f0-9]{16,64}$/.test(token)) {
    errors.add('token', 'That link is not valid.')
  }

  if (!errors.empty) throw badRequest('We could not read that order reference.', { fields: errors.fields })

  return { orderNumber, ...(token === undefined ? {} : { token }) }
}
