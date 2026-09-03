/**
 * The temporary Add to Cart interface.
 *
 * The real cart — a persisted store, a header badge that counts, a cart page —
 * is the next phase (docs/IMPLEMENTATION_PLAN.md §10). This module exists so
 * the product page can be finished against the shape it will really call,
 * rather than against a `TODO` that gets rewritten later.
 *
 * **It deliberately does not persist anything.** Lines are held in a
 * module-level array that dies with the page. Nothing is written to
 * localStorage, nothing is sent anywhere, and the header badge is unaffected.
 * The UI says so in as many words after a successful add — a button that
 * silently pretends to work is worse than one that is honest about being
 * scaffolding, because it invites someone to trust a cart that will be empty
 * when they reach checkout.
 *
 * When the store lands, `addToCart` becomes a call into it and the components
 * that call it do not change.
 */

export interface CartDraftLine {
  productId: string
  slug: string
  name: string
  quantity: number
  /** Integer cents, already including any option surcharge. */
  unitPriceCents: number
  currency: string
  /** Storage file id of the image to show on the cart line, if any. */
  imageFileId?: string
  imageAlt: string
}

/** Everything added this page-load. Cleared by any navigation that reloads. */
const draftLines: CartDraftLine[] = []

export class CartUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CartUnavailableError'
  }
}

/**
 * Records an intent to add a product to the cart.
 *
 * Asynchronous because the real implementation will be — the caller's loading
 * and error handling is therefore written once, now, against the final shape.
 */
export function addToCart(line: CartDraftLine): Promise<void> {
  if (line.quantity < 1) {
    return Promise.reject(new CartUnavailableError('Quantity must be at least 1.'))
  }

  draftLines.push(line)
  return Promise.resolve()
}

/** The draft lines, for debugging. Not wired to any UI. */
export function getDraftLines(): readonly CartDraftLine[] {
  return draftLines
}

/**
 * Whether the cart is a real, persisted cart yet.
 *
 * Components read this to decide whether to show the "not connected yet"
 * caveat. Flipping it to `true` when the store lands removes every caveat at
 * once, with no hunting through the UI for stale wording.
 */
export const isCartConnected = false
