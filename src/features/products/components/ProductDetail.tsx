import { useState } from 'react'
import { Link } from 'react-router-dom'

import { DevelopmentDataNotice } from '@/components/feedback/DevelopmentDataNotice'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Container } from '@/components/layout/Container'
import { Badge, Button } from '@/components/ui'
import { MapPinIcon, NoShippingIcon } from '@/components/icons'
import { addToCart, isCartConnected } from '@/features/cart/api/cartInterface'
import { siteConfig } from '@/lib/siteConfig'
import { BADGE_LABELS, DIETARY_LABELS } from '../types'
import type { Product } from '../types'

import { AvailabilityIndicator } from './AvailabilityIndicator'
import { PriceDisplay } from './PriceDisplay'
import { ProductGallery } from './ProductGallery'
import { QuantitySelector } from './QuantitySelector'

import './product-detail.css'

type AddState = 'idle' | 'adding' | 'added' | 'error'

interface ProductDetailProps {
  product: Product
}

/**
 * A section of prose under the buy panel, rendered only when it has content.
 *
 * Empty sections are omitted rather than shown with a placeholder line: a
 * heading followed by nothing reads as a fault, and the bakehouse has not
 * supplied every field for every product.
 */
function DetailSection({
  title,
  body,
  tone = 'default',
}: {
  title: string
  body: string | undefined
  tone?: 'default' | 'warning'
}) {
  if (body === undefined || body.trim().length === 0) return null

  return (
    <section className={`product-detail__section product-detail__section--${tone}`}>
      <h2 className="product-detail__section-title">{title}</h2>
      <p className="product-detail__section-body">{body}</p>
    </section>
  )
}

/**
 * The product page for a standard product.
 *
 * Purely presentational — it takes a fully loaded `Product` and renders it, so
 * loading, error and not-found live in the page above and this stays directly
 * testable.
 *
 * ## Unbuyable states
 *
 * Three of them, each handled distinctly rather than lumped into one disabled
 * button:
 *
 * - **Sold out.** The quantity control and the button are disabled and the
 *   button says so, so the reason is on the control itself and not only in a
 *   badge somewhere above it.
 * - **A cake.** Its price depends on a weight the customer has not chosen yet,
 *   so adding one to a cart would be adding an unpriced line. The panel says
 *   what is missing and points at the cakes page instead of failing silently.
 * - **The cart itself.** Not built yet. Rather than a button that appears to
 *   work, a successful add says plainly that nothing was saved.
 */
export function ProductDetail({ product }: ProductDetailProps) {
  const [quantity, setQuantity] = useState(1)
  const [addState, setAddState] = useState<AddState>('idle')

  const isSoldOut = product.availability === 'sold_out'
  const isCake = product.type === 'cake'
  const canBuy = !isSoldOut && !isCake

  // An untracked product has no meaningful ceiling, so the stepper has none.
  const maxQuantity = product.trackInventory ? Math.max(product.stock, 0) : undefined

  const secondaryBadges = product.badges.filter((badge) => badge !== 'best_seller')

  async function handleAdd() {
    setAddState('adding')
    try {
      await addToCart({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        quantity,
        unitPriceCents: product.priceCents,
        currency: product.currency,
        ...(product.imageFileId !== undefined ? { imageFileId: product.imageFileId } : {}),
        imageAlt: product.imageAlt,
      })
      setAddState('added')
    } catch {
      setAddState('error')
    }
  }

  return (
    <Container className="product-detail">
      <Breadcrumbs
        className="product-detail__crumbs"
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          { label: product.categoryName, to: `/shop/${product.categorySlug}` },
          { label: product.name },
        ]}
      />

      <DevelopmentDataNotice subject="details" className="product-detail__notice" />

      <div className="product-detail__layout">
        <ProductGallery
          images={product.images}
          fallbackAlt={product.imageAlt}
          className="product-detail__gallery"
        />

        <div className="product-detail__panel">
          <Link to={`/shop/${product.categorySlug}`} className="product-detail__category">
            {product.categoryName}
          </Link>

          <h1 className="product-detail__title">{product.name}</h1>

          {product.shortDescription !== undefined ? (
            <p className="product-detail__lede">{product.shortDescription}</p>
          ) : null}

          <div className="product-detail__price-row">
            <PriceDisplay
              priceCents={product.priceCents}
              compareAtPriceCents={product.compareAtPriceCents}
              currency={product.currency}
              from={isCake}
              size="lg"
            />

            <AvailabilityIndicator
              availability={product.availability}
              stock={product.trackInventory ? product.stock : undefined}
            />
          </div>

          {secondaryBadges.length > 0 || product.dietaryTags.length > 0 ? (
            <ul className="product-detail__badges" role="list">
              {secondaryBadges.map((badge) => (
                <li key={badge}>
                  <Badge tone={badge === 'eggless' ? 'green' : 'pink'} size="sm">
                    {BADGE_LABELS[badge]}
                  </Badge>
                </li>
              ))}
              {product.dietaryTags.map((tag) => (
                <li key={tag}>
                  <Badge tone="neutral" size="sm">
                    {DIETARY_LABELS[tag]}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}

          {isCake ? (
            <div className="product-detail__unavailable" role="note">
              <p>
                This is a celebration cake — the price depends on the weight and flavour you
                choose. Ordering options are being built now.
              </p>
              <Link to="/cakes" className="product-detail__unavailable-link">
                How cake ordering works
              </Link>
            </div>
          ) : (
            <div className="product-detail__buy">
              <QuantitySelector
                value={quantity}
                onChange={setQuantity}
                max={maxQuantity}
                disabled={isSoldOut}
              />

              <Button
                size="lg"
                fullWidth
                disabled={!canBuy || addState === 'adding'}
                onClick={() => {
                  void handleAdd()
                }}
              >
                {isSoldOut ? 'Sold out' : addState === 'adding' ? 'Adding…' : 'Add to cart'}
              </Button>
            </div>
          )}

          {/*
            Always present so the message is announced when it appears, rather
            than the live region itself being inserted with text already in it —
            which many screen readers do not announce at all.
          */}
          <p className="product-detail__add-status" role="status">
            {addState === 'added' && !isCartConnected
              ? 'Added — but the cart is not connected yet, so nothing has been saved. Checkout arrives in the next update.'
              : addState === 'added'
                ? `${String(quantity)} × ${product.name} added to your cart.`
                : addState === 'error'
                  ? "That didn't work. Please try again."
                  : ''}
          </p>

          <div className="product-detail__pickup">
            <p className="product-detail__pickup-line">
              <NoShippingIcon className="product-detail__pickup-icon" />
              <span>
                <strong>Pickup only.</strong> Shipping is currently unavailable.
              </span>
            </p>
            <p className="product-detail__pickup-line">
              <MapPinIcon className="product-detail__pickup-icon" />
              <span>
                Collect from {siteConfig.pickupLocation} · {siteConfig.businessHours}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="product-detail__sections">
        <DetailSection title="About this bake" body={product.description} />
        <DetailSection title="Ingredients" body={product.ingredients} />
        <DetailSection title="Allergens" body={product.allergens} tone="warning" />
        <DetailSection title="Serving" body={product.servingInfo} />
        <DetailSection title="Storage" body={product.storageInfo} />
        <DetailSection title="Pickup" body={product.pickupInfo} />
      </div>
    </Container>
  )
}
