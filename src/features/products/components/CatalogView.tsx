import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { DevelopmentDataNotice } from '@/components/feedback/DevelopmentDataNotice'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import type { Crumb } from '@/components/layout/Breadcrumbs'
import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { useCategories } from '@/features/categories/api/queries'
import { useCatalog } from '../api/queries'
import {
  applyCatalogQuery,
  countActiveFilters,
  parseCatalogQuery,
  toSearchParams,
} from '../catalog/catalogQuery'
import type { CatalogQuery } from '../catalog/catalogQuery'

import { CatalogFilters } from './CatalogFilters'
import { ProductGrid } from './ProductGrid'
import { SortSelect } from './SortSelect'

import './catalog-view.css'

interface CatalogViewProps {
  /** The page's `h1`. */
  heading: string
  eyebrow?: string
  description?: string
  breadcrumbs: readonly Crumb[]
  /** Restricts the listing to one category. Comes from the route. */
  categorySlug?: string | undefined
}

/**
 * The shared body of `/shop` and `/shop/:category`.
 *
 * One component rather than two nearly identical pages: the only differences
 * between them are the heading, the breadcrumb trail and whether a category
 * restricts the list. Duplicating a listing to change three strings is how the
 * two drift apart — a fix applied to one and not the other.
 *
 * Data comes from `useCatalog`, which is a single cached query shared with the
 * homepage, so moving between the shop, a category and back issues no further
 * requests. Filtering and sorting are pure functions over that cached list, so
 * changing a filter re-renders without touching the network.
 */
export function CatalogView({
  heading,
  eyebrow,
  description,
  breadcrumbs,
  categorySlug,
}: CatalogViewProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  const catalog = useCatalog()
  const categories = useCategories()

  const query = useMemo(() => parseCatalogQuery(searchParams), [searchParams])

  const products = useMemo(
    () => applyCatalogQuery(catalog.data ?? [], query, { categorySlug }),
    [catalog.data, query, categorySlug],
  )

  /*
   * `replace` rather than push: ticking three filter boxes should not put three
   * entries in the history, or "back" would walk them one at a time instead of
   * leaving the shop. Changing category is a Link, so that *does* push.
   */
  const updateQuery = useCallback(
    (next: CatalogQuery) => {
      setSearchParams(toSearchParams(next), { replace: true })
    },
    [setSearchParams],
  )

  const clearFilters = useCallback(() => {
    updateQuery({ ...query, inStockOnly: false, dietary: [] })
  }, [query, updateQuery])

  if (catalog.isError) {
    return (
      <Container>
        <div className="catalog-view__header">
          <Breadcrumbs items={breadcrumbs} />
          <h1 className="catalog-view__title">{heading}</h1>
        </div>

        <ErrorState
          bare
          error={catalog.error}
          title="We couldn't load the shop"
          description="The counter is still there — the page just couldn't reach it. Please try again."
          onRetry={() => void catalog.refetch()}
          showHomeLink={false}
        />
      </Container>
    )
  }

  const filtersActive = countActiveFilters(query) > 0
  const total = catalog.data?.length ?? 0

  return (
    <Container className="catalog-view">
      <div className="catalog-view__header">
        <Breadcrumbs items={breadcrumbs} />
        {eyebrow ? <p className="catalog-view__eyebrow">{eyebrow}</p> : null}
        <h1 className="catalog-view__title">{heading}</h1>
        {description ? <p className="catalog-view__description">{description}</p> : null}
      </div>

      <DevelopmentDataNotice className="catalog-view__notice" />

      <div className="catalog-view__layout">
        <aside className="catalog-view__sidebar">
          <CatalogFilters
            categories={categories.data ?? []}
            categoriesLoading={categories.isPending}
            activeCategorySlug={categorySlug}
            query={query}
            onQueryChange={updateQuery}
          />
        </aside>

        <div className="catalog-view__main">
          <div className="catalog-view__toolbar">
            {/*
              Announced politely so a screen reader hears "12 desserts" after a
              filter changes. Without it, the grid silently rebuilds and there
              is no feedback that anything happened.
            */}
            <p className="catalog-view__count" role="status">
              {catalog.isPending
                ? 'Loading desserts…'
                : `${String(products.length)} ${products.length === 1 ? 'dessert' : 'desserts'}`}
            </p>

            <SortSelect
              value={query.sort}
              onChange={(sort) => {
                updateQuery({ ...query, sort })
              }}
              className="catalog-view__sort"
            />
          </div>

          {!catalog.isPending && products.length === 0 ? (
            <EmptyState
              bordered
              title={filtersActive ? 'Nothing matches those filters' : 'Nothing here just yet'}
              description={
                filtersActive
                  ? 'Try clearing a filter — there is usually something fresh out of the oven.'
                  : total === 0
                    ? 'The catalogue is still being set up. Please check back shortly.'
                    : 'This selection is empty right now. Have a look at the other categories.'
              }
              action={
                filtersActive ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Link to="/shop" className={buttonClassName({ variant: 'secondary' })}>
                    Browse everything
                  </Link>
                )
              }
            />
          ) : (
            <ProductGrid
              products={products}
              loading={catalog.isPending}
              skeletonCount={6}
              columns={3}
              prioritiseFirstRow
            />
          )}
        </div>
      </div>
    </Container>
  )
}
