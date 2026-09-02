import { Link } from 'react-router-dom'

import { ProductImage } from '@/components/media'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import type { ProductSummary } from '../types'

import { PriceDisplay } from './PriceDisplay'

import './dessert-rail.css'

interface DessertRailProps {
  products: readonly ProductSummary[]
  loading?: boolean
  skeletonCount?: number
  /** Names the scrollable region for assistive technology. Required. */
  label: string
  className?: string
}

/**
 * A horizontally scrolling rail of desserts with overlaid captions.
 *
 * Presentational only — it takes products and renders them, which keeps it
 * directly testable and lets the section above own data fetching (the same
 * split as `BestSellers` and `ProductGrid`).
 *
 * The rail is a labelled, focusable `region`. A scroll container that is not
 * focusable cannot be scrolled with a keyboard at all, so the `tabIndex` here
 * is what makes it operable, not a violation.
 */
export function DessertRail({
  products,
  loading = false,
  skeletonCount = 4,
  label,
  className,
}: DessertRailProps) {
  const classes = ['dessert-rail', className].filter(Boolean).join(' ')

  if (loading) {
    return (
      <SkeletonGroup label="Loading desserts" className={classes}>
        {Array.from({ length: skeletonCount }, (_, index) => (
          <div key={index} className="dessert-rail__item">
            <Skeleton shape="rect" radius="card" className="dessert-rail__skeleton" />
          </div>
        ))}
      </SkeletonGroup>
    )
  }

  return (
    <div className={classes} role="region" aria-label={label} tabIndex={0}>
      {products.map((product) => (
        <article key={product.id} className="dessert-rail__item">
          <Link to={`/product/${product.slug}`} className="dessert-card">
            <ProductImage
              {...(product.imageFileId !== undefined ? { fileId: product.imageFileId } : {})}
              alt=""
              ratio="portrait"
              rounded="card"
              placeholderLabel={false}
              className="dessert-card__image"
            />

            <span className="dessert-card__overlay">
              <span className="dessert-card__category">{product.categoryName}</span>
              <span className="dessert-card__name">{product.name}</span>
              <PriceDisplay
                priceCents={product.priceCents}
                currency={product.currency}
                from={product.type === 'customizable'}
                size="sm"
                className="dessert-card__price"
              />
            </span>
          </Link>
        </article>
      ))}
    </div>
  )
}
