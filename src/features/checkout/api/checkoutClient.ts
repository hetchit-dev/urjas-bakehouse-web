import { ExecutionMethod } from 'appwrite'

import { appwriteConfig, getAccount, getFunctions } from '@/lib/appwrite'

import {
  envelopeSchema,
  toCheckoutQuote,
  toPaymentSession,
  toPlacedOrder,
  toPlacedOrderView,
  toRejectedLines,
} from '../schemas'
import { CheckoutFailure } from '../types'
import type {
  CheckoutQuote,
  PlaceOrderRequest,
  PlacedOrder,
  PlacedOrderView,
  QuoteRequest,
} from '../types'

/**
 * Talking to the `create-order` Function.
 *
 * ## Why the browser cannot do this itself
 *
 * It is not that writing an order from the client would be inconvenient — it is
 * that it is impossible. `orders` and `order_items` grant **create to no role
 * at all**, so a session, however authenticated, has nowhere to write. The
 * function holds a server API key, which bypasses table permissions, and it is
 * the only thing in the system that can produce an order row. Everything about
 * an order that matters — its prices, its total, its number, its status — is
 * therefore decided somewhere the customer cannot reach.
 *
 * This module sends identifiers and quantities, and reads back what the server
 * decided. See docs/IMPLEMENTATION_PLAN.md §12.
 */

const QUOTE_PATH = '/checkout/quote'
const ORDER_PATH = '/checkout/order'
const LOOKUP_PATH = '/checkout/lookup'
const PAY_PATH = '/checkout/pay'

/**
 * Proves who is asking, when anybody is.
 *
 * A signed-in customer's order has to be filed under their account, and the
 * function will not take the browser's word for which account that is. A JWT is
 * a signed statement from Appwrite that the bearer holds a session; the
 * function verifies it before believing the user id inside.
 *
 * No session means no token, which produces a guest order — a normal way to buy
 * a cake here, not a failure.
 */
async function mintSessionToken(): Promise<string | undefined> {
  try {
    const { jwt } = await getAccount().createJWT()
    return jwt
  } catch {
    /*
     * Not signed in, or the session has gone. Either way this is a guest
     * checkout, which works. Refusing to let somebody buy something because a
     * token could not be minted would be the wrong failure by a long way.
     */
    return undefined
  }
}

/** Custom, not `x-appwrite-*`: Appwrite owns that prefix on an execution's headers. */
const JWT_HEADER = 'x-ub-session-jwt'

function failureFrom(payload: unknown, fallbackMessage: string): CheckoutFailure {
  const parsed = envelopeSchema.safeParse(payload)

  if (!parsed.success || parsed.data.ok) {
    return new CheckoutFailure('server_error', fallbackMessage)
  }

  const { error, requestId } = parsed.data
  const code = ([
    'bad_request',
    'unauthorized',
    'not_found',
    'cart_changed',
    'conflict',
    'misconfigured',
    'server_error',
  ] as const).find((known) => known === error.code)

  return new CheckoutFailure(code ?? 'server_error', error.message, {
    ...(error.fields === undefined ? {} : { fields: error.fields }),
    ...(error.lines === undefined
      ? {}
      : { lines: toRejectedLines(error.lines) }),
    requestId,
  })
}

async function execute(path: string, body: unknown, jwt: string | undefined): Promise<unknown> {
  const functionId = appwriteConfig.functions.createOrder

  if (functionId.length === 0) {
    throw new CheckoutFailure(
      'misconfigured',
      'Checkout is not available yet. Please get in touch and we will take your order directly.',
    )
  }

  let execution
  try {
    execution = await getFunctions().createExecution({
      functionId,
      body: JSON.stringify(body),
      xpath: path,
      method: ExecutionMethod.POST,
      headers: jwt === undefined ? {} : { [JWT_HEADER]: jwt },
    })
  } catch (cause) {
    throw new CheckoutFailure(
      'unreachable',
      "We couldn't reach the bakehouse. Check your connection and try again — nothing was charged.",
      { cause },
    )
  }

  let payload: unknown
  try {
    payload = JSON.parse(execution.responseBody)
  } catch {
    /*
     * An execution that crashed, timed out, or was rate-limited answers with
     * something that is not our envelope. `responseStatusCode` is the
     * function's own status when it ran and 0 when it did not.
     */
    throw new CheckoutFailure(
      'server_error',
      'Something went wrong on our side. Nothing was charged and no order was placed.',
    )
  }

  const parsed = envelopeSchema.safeParse(payload)
  if (!parsed.success || !parsed.data.ok) {
    throw failureFrom(payload, 'Something went wrong on our side. Please try again.')
  }

  return parsed.data.data
}

/**
 * Retries once, and only for a stale session token.
 *
 * A JWT lasts fifteen minutes, and somebody can sit on a checkout page longer
 * than that. Minting a fresh one and trying again turns "your session expired"
 * into nothing the customer ever sees. Nothing else is retried: the endpoint is
 * idempotent by key, not by accident, and re-sending a request that failed for
 * any other reason is how duplicate orders happen.
 */
async function executeWithSession(path: string, body: unknown): Promise<unknown> {
  const jwt = await mintSessionToken()

  try {
    return await execute(path, body, jwt)
  } catch (error) {
    if (!(error instanceof CheckoutFailure) || error.code !== 'unauthorized' || jwt === undefined) {
      throw error
    }
    return execute(path, body, await mintSessionToken())
  }
}

/**
 * Prices a basket without ordering anything.
 *
 * The number this returns is the number an order will be created for, because
 * both routes run the same calculation over the same catalogue. Use it to show
 * a customer the total before they commit, and to show them what changed if
 * something in the basket has moved on.
 */
export async function requestCheckoutQuote(request: QuoteRequest): Promise<CheckoutQuote> {
  return toCheckoutQuote(await executeWithSession(QUOTE_PATH, request))
}

/**
 * Creates the pending order.
 *
 * Safe to call again with the same `idempotencyKey`: the second call returns
 * the first call's order with `reused: true` rather than creating another. That
 * is what makes a timed-out request recoverable — the browser cannot tell a
 * request that failed from one whose reply was lost, and only the server can.
 */
export async function placeOrder(request: PlaceOrderRequest): Promise<PlacedOrder> {
  return toPlacedOrder(await executeWithSession(ORDER_PATH, request))
}

/**
 * Reads an order back from the server.
 *
 * **This is what makes the return from Stripe safe to render.** The success URL
 * proves that a browser followed a link — nothing more. It can be typed by
 * hand, bookmarked, shared, or reached by somebody who abandoned payment. So
 * none of the confirmation screens display anything they were handed by the
 * redirect: they call this, and show whatever state Stripe's *webhook* has left
 * the order in.
 *
 * `token` is the order's own read capability, generated server-side and carried
 * in the confirmation URL. A signed-in customer does not need it — their
 * session owns the order — but sending it anyway keeps one code path for guests
 * and account holders alike.
 */
export async function lookupOrder(
  orderNumber: string,
  token?: string,
): Promise<PlacedOrderView> {
  return toPlacedOrderView(
    await executeWithSession(LOOKUP_PATH, {
      orderNumber,
      ...(token === undefined ? {} : { token }),
    }),
  )
}

/**
 * Asks for a fresh payment page for an order that is still unpaid.
 *
 * Needed whenever the first attempt did not finish: a card declined, a customer
 * who pressed back, a session that timed out while they found their wallet.
 * Without it the only way forward is to rebuild the basket, while the order
 * they already placed sits holding stock until it expires.
 *
 * The amount is **not** recalculated — the server charges what the order says.
 */
export async function requestPaymentSession(
  orderNumber: string,
  token?: string,
): Promise<{ orderNumber: string; checkoutUrl: string | null }> {
  return toPaymentSession(
    await executeWithSession(PAY_PATH, {
      orderNumber,
      ...(token === undefined ? {} : { token }),
    }),
  )
}

/**
 * Sends the customer to Stripe.
 *
 * `assign` rather than `replace`: the browser's back button should return them
 * to our checkout, not skip past it to the basket. Stripe's page is a
 * destination, not a redirect step.
 */
export function goToPayment(checkoutUrl: string): void {
  window.location.assign(checkoutUrl)
}
