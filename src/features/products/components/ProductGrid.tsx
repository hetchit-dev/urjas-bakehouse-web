import { Card, Skeleton, SkeletonGroup } from '@/components/ui'
import { EmptyState } from '@/components/feedback/EmptyState'
import type { ProductSummary } from '../types'

import { ProductCard } from './ProductCard'

import './product-grid.css'

interface ProductGridProps {
  products: readonly ProductSummary[]
  /** Renders skeleton cards in place of the grid. */
  loading?: boolean
  /** How many skeletons to show while loading. */
  skeletonCount?: number
  /** Number of cards per row at the widest breakpoint. */
  columns?: 2 | 3 | 4
  /** Eagerly loads the first row's images. Use above the fold only. */
  prioritiseFirstRow?: boolean
  emptyTitle?: string
  emptyDescription?: string
  className?: string
}

function ProductCardSkeleton() {
  return (
    <Card padding="none">
      <Skeleton shape="rect" height="auto" radius="none" className="product-grid__skeleton-media" />
      <div className="product-grid__skeleton-body">
        <Skeleton shape="text" width="35%" />
        <Skeleton shape="text" lines={2} />
        <Skeleton shape="text" width="45%" />
      </div>
    </Card>
  )
}

/**
 * A responsive grid of product cards, with its own loading and empty states.
 *
 * The skeletons deliberately match the real card's proportions, so the layout
 * does not jump when data arrives.
 */
export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 3,
  columns = 3,
  prioritiseFirstRow = false,
  emptyTitle = 'Nothing here just yet',
  emptyDescription = 'This selection is empty right now. Try another category — there is usually something fresh out of the oven.',
  className,
}: ProductGridProps) {
  const classes = ['product-grid', `product-grid--${String(columns)}`, className]
    .filter(Boolean)
    .join(' ')

  if (loading) {
    return (
      <SkeletonGroup label="Loading products" className={classes}>
        {Array.from({ length: skeletonCount }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </SkeletonGroup>
    )
  }

  if (products.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} bordered />
  }

  return (
    <ul className={classes} role="list">
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} priority={prioritiseFirstRow && index < columns} />
        </li>
      ))}
    </ul>
  )
}
