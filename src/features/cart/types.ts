import type { CakeWeightGrams, ProductType } from '@/features/products/types'

/**
 * The configuration that makes one cart line different from another.
 *
 * Empty for a standard product. For a cake, every field here is part of the
 * line's **identity**: two 1kg chocolate cakes with different messages are two
 * different things to bake, so they are two lines, not a line with quantity 2.
 */
export interface CartLineOptions {
  /** `product_variants.$id` — the weight tier that set the price. */
  variantId?: string
  weightGrams?: CakeWeightGrams
  flavourId?: string
  /** Denormalised so a cart line renders without re-fetching the flavour. */
  flavourName?: string
  /** The personal message to pipe, already trimmed. */
  message?: string
}

/**
 * One line in the cart.
 *
 * ## Prices here are for display only
 *
 * `unitPriceCents` exists so the cart can show a subtotal without a round trip.
 * It is **not** the price anything will be charged at. It comes from
 * localStorage, which the customer controls completely — editing it to `1` is a
 * few seconds' work in devtools.
 *
 * Checkout therefore re-prices every line server-side from the catalogue, in
 * the `create-order` Appwrite Function, and the order total is computed from
 * *that*, never from anything the browser sent. `buildQuoteLines` in
 * `features/checkout/cartRequest.ts` is where the two shapes part company: it
 * copies across the ids and the quantity and drops the price, the name and the
 * image, so a request has nowhere to carry one. See
 * docs/IMPLEMENTATION_PLAN.md §12.
 *
 * The same reasoning applies to `name`, `flavourName` and the image: they are
 * denormalised copies for rendering, and the server uses its own catalogue.
 */
export interface CartLine {
  /**
   * Identity, derived from the product and its configuration. Two adds with
   * the same id increase a quantity; a different id starts a new line.
   */
  id: string
  productId: string
  slug: string
  name: string
  type: ProductType
  quantity: number
  /** Display only — see the note above. Integer cents. */
  unitPriceCents: number
  currency: string
  imageFileId?: string
  imageAlt: string
  options: CartLineOptions
  /** ISO 8601. Keeps the cart in a stable, meaningful order. */
  addedAt: string
}

export interface CartState {
  lines: readonly CartLine[]
}

/** What a caller passes to `addToCart`. Identity and timestamp are derived. */
export type CartLineInput = Omit<CartLine, 'id' | 'addedAt'> & {
  id?: never
  addedAt?: never
}
