import { useCallback, useEffect, useSyncExternalStore } from 'react'

import {
  addToCart,
  clearCart,
  decreaseQuantity,
  getCartState,
  getServerCartState,
  hydrateCart,
  increaseQuantity,
  removeFromCart,
  selectItemCount,
  selectSubtotalCents,
  setQuantity,
  subscribe,
  watchOtherTabs,
} from '../store'
import type { CartLine, CartState } from '../types'

/**
 * Subscribes to one derived slice of the cart.
 *
 * `useSyncExternalStore` rather than an effect-based subscription: it is the
 * API React added for exactly this, and it is tear-free under concurrent
 * rendering — an effect-based one can render two components from two different
 * versions of the store in the same commit.
 *
 * The selector must return a **referentially stable** value for unchanged
 * state, or React re-renders forever. Primitives (a count, a subtotal) are safe
 * by value; anything object-shaped must be a slice of the state object itself,
 * which is why the store replaces state wholesale rather than mutating it.
 */
function useCartSelector<T>(selector: (cart: CartState) => T): T {
  return useSyncExternalStore(
    subscribe,
    useCallback(() => selector(getCartState()), [selector]),
    useCallback(() => selector(getServerCartState()), [selector]),
  )
}

const selectLines = (cart: CartState) => cart.lines

/** The cart's lines, in the order they were added. */
export function useCartLines(): readonly CartLine[] {
  return useCartSelector(selectLines)
}

/** Total items, for the header badge. Three brownies count as three. */
export function useCartCount(): number {
  return useCartSelector(selectItemCount)
}

/** Integer cents. Display only — checkout re-prices server-side. */
export function useCartSubtotal(): number {
  return useCartSelector(selectSubtotalCents)
}

/**
 * The cart's operations.
 *
 * A frozen module-level object rather than one built per render, so passing it
 * into a memoised child does not defeat the memo.
 */
export const cartActions = Object.freeze({
  add: addToCart,
  remove: removeFromCart,
  setQuantity,
  increase: increaseQuantity,
  decrease: decreaseQuantity,
  clear: clearCart,
})

/**
 * Restores the persisted cart and keeps other tabs in sync.
 *
 * Mounted once, from the root layout. Hydration happens in an effect rather
 * than at module load so the first render matches what a server render would
 * produce — reading localStorage during render is the classic hydration
 * mismatch, and it would also make importing the store have a side effect.
 */
export function useCartHydration() {
  useEffect(() => {
    hydrateCart()
    return watchOtherTabs()
  }, [])
}
