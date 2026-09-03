import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui'
import { cartActions } from '@/features/cart/hooks/useCart'
import { formatMoney } from '@/lib/format/money'
import { calculateCakeLinePriceCents } from '../schemas'
import { formatWeight } from '../types'
import type { Product } from '../types'

import { CakeFlavourSelector } from './CakeFlavourSelector'
import { CakeMessageField } from './CakeMessageField'
import { CakeWeightSelector } from './CakeWeightSelector'
import { QuantitySelector } from './QuantitySelector'

import './cake-configurator.css'

interface CakeConfiguratorProps {
  product: Product
}

/**
 * The ordering flow for a celebration cake.
 *
 * ## What the customer chooses
 *
 * The **design** is the product itself — this page *is* "Pink Floral
 * Celebration Cake" — so it is shown as a settled first step with a way back to
 * the other designs, rather than a control that re-picks the page you are on.
 * The catalogue has no separate design entity, and inventing one would put a
 * table in the UI that does not exist in the database.
 *
 * Then: flavour, weight, quantity, and an optional message where the product
 * allows one.
 *
 * ## Price follows the weight
 *
 * Every weight carries its own stored price, so choosing one sets the price
 * outright — nothing is scaled from a base. The flavour's surcharge is added on
 * top, and both come from the catalogue rows rather than from anything computed
 * here. `calculateCakeLinePriceCents` is the single implementation, shared with
 * whatever prices a cake next.
 *
 * ## Nothing is pre-selected
 *
 * Add to Cart stays disabled until every required choice is made, and the
 * button is followed by a line naming what is still missing — a disabled button
 * with no explanation is a dead end. Defaulting the flavour would be worse
 * still: a cake nobody chose the flavour of is a cake somebody did not mean to
 * order.
 */
export function CakeConfigurator({ product }: CakeConfiguratorProps) {
  const [variantId, setVariantId] = useState<string | null>(null)
  const [flavourId, setFlavourId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const activeVariants = useMemo(
    () => product.variants.filter((variant) => variant.isActive),
    [product.variants],
  )

  const variant = activeVariants.find((item) => item.id === variantId) ?? null
  const flavour = product.flavours.find((item) => item.flavourId === flavourId) ?? null

  const needsFlavour = product.flavours.length > 0
  const missing = [
    variant === null ? 'a weight' : null,
    needsFlavour && flavour === null ? 'a flavour' : null,
  ].filter((item): item is string => item !== null)

  const isComplete = missing.length === 0
  const maxQuantity = variant ? Math.max(variant.stock, 0) : undefined

  /*
   * The chosen quantity may exceed what a newly chosen weight has in stock, so
   * it is clamped for display and for the add. Rewriting the state instead
   * would silently change a number the customer typed while they were still
   * looking at it.
   */
  const effectiveQuantity =
    maxQuantity === undefined ? quantity : Math.min(quantity, Math.max(maxQuantity, 1))

  const lineTotalCents = variant
    ? calculateCakeLinePriceCents(variant, flavour ?? undefined, effectiveQuantity)
    : 0
  const unitPriceCents = variant ? lineTotalCents / effectiveQuantity : 0

  const lowestPriceCents = activeVariants.reduce(
    (lowest, item) => Math.min(lowest, item.priceCents),
    Number.POSITIVE_INFINITY,
  )

  function handleAdd() {
    if (!variant || !isComplete) return

    cartActions.add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      type: 'cake',
      quantity: effectiveQuantity,
      unitPriceCents,
      currency: product.currency,
      ...(product.imageFileId !== undefined ? { imageFileId: product.imageFileId } : {}),
      imageAlt: product.imageAlt,
      options: {
        variantId: variant.id,
        weightGrams: variant.weightGrams,
        ...(flavour ? { flavourId: flavour.flavourId, flavourName: flavour.name } : {}),
        ...(message.trim().length > 0 ? { message } : {}),
      },
    })

    setAdded(true)
  }

  return (
    <div className="cake-config">
      <section className="cake-config__step" aria-labelledby="cake-design-heading">
        <h2 id="cake-design-heading" className="cake-config__step-title">
          Design
        </h2>
        <p className="cake-config__design">
          <span className="cake-config__design-name">{product.name}</span>
          <Link to="/shop/cakes" className="cake-config__design-swap">
            Browse other designs
          </Link>
        </p>
      </section>

      {needsFlavour ? (
        <CakeFlavourSelector
          flavours={product.flavours}
          value={flavourId}
          onChange={(next) => {
            setFlavourId(next)
            setAdded(false)
          }}
          currency={product.currency}
          name={`flavour-${product.id}`}
        />
      ) : null}

      <CakeWeightSelector
        variants={activeVariants}
        value={variantId}
        onChange={(next) => {
          setVariantId(next)
          setAdded(false)
        }}
        currency={product.currency}
        flavourDeltaCents={flavour?.priceDeltaCents ?? 0}
        name={`weight-${product.id}`}
      />

      {product.allowsMessage ? (
        <CakeMessageField
          value={message}
          onChange={(next) => {
            setMessage(next)
            setAdded(false)
          }}
          maxLength={product.messageMaxLength}
        />
      ) : null}

      <QuantitySelector
        value={effectiveQuantity}
        onChange={(next) => {
          setQuantity(next)
          setAdded(false)
        }}
        max={maxQuantity}
        disabled={variant === null}
      />

      <div className="cake-config__total">
        <span className="cake-config__total-label">Total</span>
        <span className="cake-config__total-value">
          {variant
            ? formatMoney(lineTotalCents, product.currency)
            : Number.isFinite(lowestPriceCents)
              ? `From ${formatMoney(lowestPriceCents, product.currency)}`
              : '—'}
        </span>
      </div>

      {variant ? (
        <p className="cake-config__summary">
          {formatWeight(variant.weightGrams)}
          {flavour ? ` · ${flavour.name}` : ''}
          {effectiveQuantity > 1 ? ` · ${String(effectiveQuantity)} cakes` : ''}
        </p>
      ) : null}

      <Button size="lg" fullWidth disabled={!isComplete} onClick={handleAdd}>
        Add to cart
      </Button>

      {/*
        Always rendered so the message is announced when it appears. A live
        region inserted with text already inside it is unreliably announced.
      */}
      <p className="cake-config__status" role="status">
        {!isComplete
          ? `Choose ${missing.join(' and ')} to continue.`
          : added
            ? `Added to your cart — ${formatWeight(variant?.weightGrams ?? 500)}${flavour ? `, ${flavour.name}` : ''}.`
            : ''}
      </p>
    </div>
  )
}
