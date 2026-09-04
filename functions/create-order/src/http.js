/**
 * The response envelope, and the failures that fit in it.
 *
 * Every route answers the same two shapes:
 *
 *   { ok: true,  requestId, data:  { ... } }
 *   { ok: false, requestId, error: { code, message, fields?, lines? } }
 *
 * One envelope rather than "sometimes a bare object, sometimes an error" means
 * the browser parses one schema and branches on `ok`, instead of guessing from
 * the status code what the body might be.
 *
 * `message` is written for a customer to read. Nothing here ever carries a
 * database error string, a stack, or an id the caller did not already send —
 * an order lookup that failed and an order that belongs to somebody else must
 * be indistinguishable, or the endpoint becomes a way to discover which orders
 * exist.
 */

/** Failure codes. The browser branches on these, never on the wording. */
export const ERROR_CODES = {
  badRequest: 'bad_request',
  unauthorized: 'unauthorized',
  notFound: 'not_found',
  /** The cart no longer matches the catalogue. `lines` says which lines and why. */
  cartChanged: 'cart_changed',
  conflict: 'conflict',
  misconfigured: 'misconfigured',
  serverError: 'server_error',
}

const STATUS_FOR_CODE = {
  [ERROR_CODES.badRequest]: 400,
  [ERROR_CODES.unauthorized]: 401,
  [ERROR_CODES.notFound]: 404,
  [ERROR_CODES.cartChanged]: 409,
  [ERROR_CODES.conflict]: 409,
  [ERROR_CODES.misconfigured]: 500,
  [ERROR_CODES.serverError]: 500,
}

/**
 * A failure that is safe to send back as-is.
 *
 * Anything thrown that is *not* one of these becomes a generic 500, because an
 * unplanned throw is by definition something nobody decided a customer should
 * read.
 */
export class CheckoutError extends Error {
  constructor(code, message, extra = {}) {
    super(message)
    this.name = 'CheckoutError'
    this.code = code
    this.extra = extra
  }
}

export const badRequest = (message, extra) =>
  new CheckoutError(ERROR_CODES.badRequest, message, extra)

export const conflict = (message, extra) => new CheckoutError(ERROR_CODES.conflict, message, extra)

/** Correlates a customer's report ("it said something went wrong") with a log line. */
export function newRequestId() {
  return Math.random().toString(36).slice(2, 10)
}

export function sendOk(res, requestId, data, status = 200) {
  return res.json({ ok: true, requestId, data }, status)
}

export function sendError(res, requestId, error) {
  const code = error instanceof CheckoutError ? error.code : ERROR_CODES.serverError
  const message =
    error instanceof CheckoutError
      ? error.message
      : 'Something went wrong on our side. Nothing was charged and no order was placed.'

  const body = { code, message, ...(error instanceof CheckoutError ? error.extra : {}) }
  return res.json({ ok: false, requestId, error: body }, STATUS_FOR_CODE[code] ?? 500)
}
