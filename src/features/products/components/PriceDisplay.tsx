import { formatMoney } from '@/lib/format/money'

import './price-display.css'

interface PriceDisplayProps {
  /** Price in integer cents. */
  priceCents: number
  /** Original price in cents, when the item is discounted. */
  compareAtPriceCents?: number | undefined
  currency?: string
  /**
   * Renders "From $48.00". Used for customizable products, whose price depends
   * on the weight tier the customer picks.
   */
  from?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Renders a price.
 *
 * The whole thing is wrapped in one element with an `aria-label`, so a screen
 * reader announces "From 48 dollars, reduced from 60 dollars" as a single
 * coherent phrase rather than reading a struck-through number as though it
 * were still the price.
 */
export function PriceDisplay({
  priceCents,
  compareAtPriceCents,
  currency,
  from = false,
  size = 'md',
  className,
}: PriceDisplayProps) {
  const price = formatMoney(priceCents, currency)
  const isDiscounted = compareAtPriceCents !== undefined && compareAtPriceCents > priceCents
  const compareAt = isDiscounted ? formatMoney(compareAtPriceCents, currency) : null

  const label = [from ? 'From' : null, price, compareAt ? `reduced from ${compareAt}` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <p
      className={['price', `price--${size}`, className].filter(Boolean).join(' ')}
      aria-label={label}
    >
      <span aria-hidden="true">
        {from ? <span className="price__prefix">From </span> : null}
        <span className="price__amount">{price}</span>
        {compareAt ? <s className="price__compare">{compareAt}</s> : null}
      </span>
    </p>
  )
}
