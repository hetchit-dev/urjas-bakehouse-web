/**
 * Reordering a list by one position.
 *
 * Kept apart from `ReorderControls` because a module that exports both a
 * component and a plain function defeats React Fast Refresh — the same split
 * as `buttonStyles.ts` and `authContext.ts`.
 */

/**
 * Returns the list with the item at `index` moved one place in `direction`, or
 * `null` when that would fall off either end.
 */
export function moveInList<T>(items: readonly T[], index: number, direction: -1 | 1): T[] | null {
  const target = index + direction
  if (target < 0 || target >= items.length) return null

  const next = [...items]
  const moved = next[index]
  const displaced = next[target]
  if (moved === undefined || displaced === undefined) return null

  next[index] = displaced
  next[target] = moved
  return next
}
