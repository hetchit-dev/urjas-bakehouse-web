import { DEFAULT_SORT, isSortOption } from '../types'
import type { DietaryTag, ProductSummary, SortOption } from '../types'

/**
 * The listing's state, all of it derived from the URL.
 *
 * Keeping it in the URL rather than component state is what makes a filtered
 * listing shareable, survivable across a refresh, and correct with the back
 * button — and it means there is exactly one copy of this state, so the panel
 * and the grid cannot disagree.
 *
 * The **category is not in here**: it is the route (`/shop/:category`), so that
 * each category keeps one canonical, linkable URL rather than being expressible
 * two different ways.
 */
export interface CatalogQuery {
  sort: SortOption
  /** Hides products that cannot be bought right now. */
  inStockOnly: boolean
  dietary: readonly DietaryTag[]
}

export const DEFAULT_CATALOG_QUERY: CatalogQuery = {
  sort: DEFAULT_SORT,
  inStockOnly: false,
  dietary: [],
}

const PARAM_SORT = 'sort'
const PARAM_STOCK = 'availability'
const PARAM_DIET = 'diet'

const DIETARY_VALUES: readonly DietaryTag[] = [
  'eggless',
  'nut_free',
  'gluten_free',
  'vegetarian',
  'contains_nuts',
  'contains_dairy',
]

function isDietaryTag(value: string): value is DietaryTag {
  return (DIETARY_VALUES as readonly string[]).includes(value)
}

/**
 * Reads the listing state out of the query string.
 *
 * Unrecognised values fall back to the default rather than throwing: a URL is
 * user input, and a hand-edited `?sort=cheapest` should show the shop, not an
 * error page.
 */
export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  const sort = params.get(PARAM_SORT) ?? ''
  const diet = (params.get(PARAM_DIET) ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(isDietaryTag)

  return {
    sort: isSortOption(sort) ? sort : DEFAULT_SORT,
    inStockOnly: params.get(PARAM_STOCK) === 'in-stock',
    // De-duplicated so `?diet=eggless,eggless` cannot filter twice.
    dietary: [...new Set(diet)],
  }
}

/**
 * Writes the listing state back to a query string, omitting defaults.
 *
 * Omitting them keeps `/shop` clean when nothing is filtered, so the plain URL
 * is the one people copy.
 */
export function toSearchParams(query: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.sort !== DEFAULT_SORT) params.set(PARAM_SORT, query.sort)
  if (query.inStockOnly) params.set(PARAM_STOCK, 'in-stock')
  if (query.dietary.length > 0) params.set(PARAM_DIET, query.dietary.join(','))
  return params
}

/** How many filters are on, for the mobile "Filters (2)" button. */
export function countActiveFilters(query: CatalogQuery): number {
  return (query.inStockOnly ? 1 : 0) + query.dietary.length
}

/* -------------------------------------------------------------------------- */
/*  Applying                                                                  */
/* -------------------------------------------------------------------------- */

function compareByName(a: ProductSummary, b: ProductSummary): number {
  return a.name.localeCompare(b.name, 'en-CA')
}

/**
 * Orders a listing.
 *
 * Every comparator ends in a name comparison so the order is total and stable —
 * without it, two products at the same price would swap places between renders
 * depending on the sort implementation, which reads as a flicker.
 *
 * `featured` is not "unsorted": it is the bakehouse's own order — featured
 * items, then best sellers, then the curated `sortOrder`.
 */
export function sortProducts(
  products: readonly ProductSummary[],
  sort: SortOption,
): readonly ProductSummary[] {
  const items = [...products]

  switch (sort) {
    case 'price-asc':
      return items.sort((a, b) => a.priceCents - b.priceCents || compareByName(a, b))

    case 'price-desc':
      return items.sort((a, b) => b.priceCents - a.priceCents || compareByName(a, b))

    case 'newest':
      return items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          compareByName(a, b),
      )

    case 'featured':
      return items.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          Number(b.isBestSeller) - Number(a.isBestSeller) ||
          a.sortOrder - b.sortOrder ||
          compareByName(a, b),
      )
  }
}

export interface ApplyOptions {
  /** Restricts the listing to one category. Comes from the route, not the URL query. */
  categorySlug?: string | undefined
}

/**
 * Filters then sorts. Pure, so the listing page can call it inside a `useMemo`
 * and re-derive without touching the network.
 *
 * Dietary tags are combined with AND — someone filtering for "eggless" and
 * "nut free" needs both to be true, not either.
 */
export function applyCatalogQuery(
  products: readonly ProductSummary[],
  query: CatalogQuery,
  options: ApplyOptions = {},
): readonly ProductSummary[] {
  const filtered = products.filter((product) => {
    if (options.categorySlug !== undefined && product.categorySlug !== options.categorySlug) {
      return false
    }

    if (query.inStockOnly && product.availability === 'sold_out') return false

    return query.dietary.every((tag) => product.dietaryTags.includes(tag))
  })

  return sortProducts(filtered, query.sort)
}
