/**
 * Number of items in the cart, for the header badge.
 *
 * A deliberate stub. The cart itself is a later phase (see
 * docs/IMPLEMENTATION_PLAN.md §10) and will be backed by a persisted Zustand
 * store; this exists now so the header can be built, styled and reviewed
 * against its real interface rather than a hard-coded zero scattered through
 * the markup.
 *
 * When the store lands, only this file changes.
 */
export function useCartCount(): number {
  return 0
}
