import { Link } from 'react-router-dom'

import { ProductImage } from '@/components/media'
import { Badge, Button, Card } from '@/components/ui'
import { AVAILABILITY_LABELS, BADGE_LABELS } from '../types'
import type { ProductSummary } from '../types'

import { PriceDisplay } from './PriceDisplay'

import './product-card.css'

interface ProductCardProps {
  product: ProductSummary
  /** Eagerly load the image. Use for the first row above the fold only. */
  priority?: boolean
  className?: string
}

/**
 * A product in a listing.
 *
 * Interaction model, which is the fiddly part of a card with two actions:
 * "View product" is a stretched link covering the whole card, so anywhere on
 * the card is clickable and there is still only **one** link in the
 * accessibility tree. "Add to cart" sits above that overlay, so it stays
 * independently clickable. The image and heading are therefore not links, which
 * avoids a screen reader hearing the same destination three times per card.
 */
export function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const {
    slug,
    name,
    categoryName,
    categorySlug,
    priceCents,
    compareAtPriceCents,
    currency,
    availability,
    badges,
    imageFileId,
    imageAlt,
    type,
  } = product

  const isSoldOut = availability === 'sold_out'
  const featured = badges.includes('best_seller')
  const secondaryBadges = badges.filter((badge) => badge !== 'best_seller').slice(0, 2)

  return (
    <Card
      as="article"
      padding="none"
      interactive
      className={['product-card', className].filter(Boolean).join(' ')}
    >
      <div className="product-card__media">
        <ProductImage
          {...(imageFileId !== undefined ? { fileId: imageFileId } : {})}
          alt={imageAlt}
          ratio="square"
          rounded="none"
          priority={priority}
        />

        {featured ? (
          <span className="product-card__flag">
            <Badge tone="gold" variant="solid" size="sm">
              {BADGE_LABELS.best_seller}
            </Badge>
          </span>
        ) : null}

        {isSoldOut ? (
          <span className="product-card__sold-out">
            <Badge tone="neutral" variant="solid">
              {AVAILABILITY_LABELS.sold_out}
            </Badge>
          </span>
        ) : null}
      </div>

      <div className="product-card__body">
        <Link to={`/shop/${categorySlug}`} className="product-card__category">
          {categoryName}
        </Link>

        <h3 className="product-card__name">{name}</h3>

        <div className="product-card__meta">
          <PriceDisplay
            priceCents={priceCents}
            compareAtPriceCents={compareAtPriceCents}
            currency={currency}
            from={type === 'customizable'}
          />

          <p
            className={`product-card__availability product-card__availability--${availability}`}
          >
            {AVAILABILITY_LABELS[availability]}
          </p>
        </div>

        {secondaryBadges.length > 0 ? (
          <ul className="product-card__badges" role="list">
            {secondaryBadges.map((badge) => (
              <li key={badge}>
                <Badge tone={badge === 'eggless' ? 'green' : 'pink'} size="sm">
                  {BADGE_LABELS[badge]}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="product-card__actions">
          {/*
            Placeholder only — the cart store is a later phase. The button is
            here so the card's final layout and spacing are settled now.
          */}
          <Button
            size="sm"
            fullWidth
            disabled={isSoldOut}
            aria-label={isSoldOut ? `${name} is sold out` : `Add ${name} to cart`}
          >
            {isSoldOut ? 'Sold out' : 'Add to cart'}
          </Button>

          <Link
            to={`/product/${slug}`}
            className="product-card__link"
            aria-label={`View ${name}`}
          >
            View product
          </Link>
        </div>
      </div>
    </Card>
  )
}
