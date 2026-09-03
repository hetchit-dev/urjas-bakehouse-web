import { useId, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button, Checkbox, Skeleton, SkeletonGroup } from '@/components/ui'
import type { Category } from '@/features/categories/types'
import { countActiveFilters, toSearchParams } from '../catalog/catalogQuery'
import type { CatalogQuery } from '../catalog/catalogQuery'
import { DIETARY_LABELS } from '../types'
import type { DietaryTag } from '../types'

import './catalog-filters.css'

/**
 * The dietary tags offered as filters.
 *
 * A deliberate subset of `DietaryTag`. "Contains nuts" and "contains dairy" are
 * warnings that belong on a product, not things a customer filters *for* — and
 * a filter that hides everything except products containing nuts would be a
 * confusing way to express "nut free".
 */
const FILTERABLE_DIETARY: readonly DietaryTag[] = ['eggless', 'nut_free', 'gluten_free']

interface CatalogFiltersProps {
  categories: readonly Category[]
  categoriesLoading: boolean
  /** The category the route is scoped to, if any. */
  activeCategorySlug?: string | undefined
  query: CatalogQuery
  onQueryChange: (next: CatalogQuery) => void
}

/**
 * The listing's filter panel.
 *
 * ## Category is navigation, not a checkbox
 *
 * Selecting a category changes the URL to `/shop/:category` rather than adding
 * a query parameter. That keeps one canonical, linkable address per category
 * instead of two ways to say the same thing, and it means the browser's back
 * button walks the categories the way a visitor expects. The current search
 * parameters are carried across, so switching category does not silently drop
 * the sort someone chose.
 *
 * ## Responsiveness without a media-query hook
 *
 * The panel is always in the DOM. On a phone it is hidden by CSS until the
 * disclosure button is pressed; from 900px up, the button is hidden and the
 * panel is a permanent sidebar. Because hiding uses `display: none`, nothing
 * inside is focusable while collapsed — a panel that is invisible but still in
 * the tab order is a classic keyboard trap.
 */
export function CatalogFilters({
  categories,
  categoriesLoading,
  activeCategorySlug,
  query,
  onQueryChange,
}: CatalogFiltersProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const activeCount = countActiveFilters(query)
  const search = toSearchParams(query).toString()
  const withSearch = (pathname: string) => (search.length > 0 ? `${pathname}?${search}` : pathname)

  function toggleDietary(tag: DietaryTag, checked: boolean) {
    onQueryChange({
      ...query,
      dietary: checked
        ? [...query.dietary, tag]
        : query.dietary.filter((existing) => existing !== tag),
    })
  }

  return (
    <div className="catalog-filters">
      <button
        type="button"
        className="catalog-filters__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((value) => !value)
        }}
      >
        <span>Filters</span>
        {activeCount > 0 ? (
          <span className="catalog-filters__count">{activeCount}</span>
        ) : null}
      </button>

      <div id={panelId} className="catalog-filters__panel" data-open={open ? 'true' : 'false'}>
        <nav className="catalog-filters__group" aria-label="Product categories">
          <h2 className="catalog-filters__legend">Categories</h2>

          {categoriesLoading ? (
            <SkeletonGroup label="Loading categories" className="catalog-filters__list">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} shape="text" width="70%" />
              ))}
            </SkeletonGroup>
          ) : (
            <ul className="catalog-filters__list" role="list">
              <li>
                <Link
                  to={withSearch('/shop')}
                  className="catalog-filters__link"
                  aria-current={activeCategorySlug === undefined ? 'page' : undefined}
                >
                  All desserts
                </Link>
              </li>

              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    to={withSearch(`/shop/${category.slug}`)}
                    className="catalog-filters__link"
                    aria-current={activeCategorySlug === category.slug ? 'page' : undefined}
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <fieldset className="catalog-filters__group">
          <legend className="catalog-filters__legend">Availability</legend>
          <Checkbox
            label="Hide sold out"
            checked={query.inStockOnly}
            onChange={(event) => {
              onQueryChange({ ...query, inStockOnly: event.target.checked })
            }}
          />
        </fieldset>

        <fieldset className="catalog-filters__group">
          <legend className="catalog-filters__legend">Dietary</legend>
          <div className="catalog-filters__choices">
            {FILTERABLE_DIETARY.map((tag) => (
              <Checkbox
                key={tag}
                label={DIETARY_LABELS[tag]}
                checked={query.dietary.includes(tag)}
                onChange={(event) => {
                  toggleDietary(tag, event.target.checked)
                }}
              />
            ))}
          </div>
        </fieldset>

        {activeCount > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onQueryChange({ ...query, inStockOnly: false, dietary: [] })
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  )
}
