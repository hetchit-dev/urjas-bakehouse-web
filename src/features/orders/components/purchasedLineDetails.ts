/**
 * The chosen options on a purchased line, in the order a customer reads them.
 *
 * Its own module rather than sitting beside `PurchasedLine`, because a file
 * that exports both a component and a plain function defeats React Fast
 * Refresh — an edit would remount the tree instead of hot-swapping it.
 *
 * Callers pass `undefined` or `null` for "not applicable" interchangeably: an
 * order read from the database spells absence one way and a server-priced quote
 * spells it the other, and neither should have to convert before rendering.
 */

export interface PurchasedLineDetail {
  label: string
  value: string
}

export function purchasedLineDetails(options: {
  variantLabel?: string | null
  flavourLabel?: string | null
  message?: string | null
}): PurchasedLineDetail[] {
  const details: PurchasedLineDetail[] = []
  if (options.variantLabel) details.push({ label: 'Weight', value: options.variantLabel })
  if (options.flavourLabel) details.push({ label: 'Flavour', value: options.flavourLabel })
  if (options.message) details.push({ label: 'Message', value: `“${options.message}”` })
  return details
}
