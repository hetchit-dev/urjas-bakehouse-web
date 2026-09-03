import { Radio, RadioGroup } from '@/components/ui'
import { formatMoney } from '@/lib/format/money'
import { formatWeight } from '../types'
import type { ProductVariant } from '../types'

import './cake-options.css'

interface CakeWeightSelectorProps {
  /** The weights this cake actually offers. Never the catalogue-wide list. */
  variants: readonly ProductVariant[]
  /** Selected `product_variants.$id`, or null when nothing is chosen yet. */
  value: string | null
  onChange: (variantId: string) => void
  currency: string
  /**
   * Added to every price shown, from the chosen flavour. Prices on this control
   * are what the customer would actually pay, not a base to add to mentally.
   */
  flavourDeltaCents?: number
  /** Radio group name. Must be unique on the page. */
  name: string
  error?: string
  className?: string
}

/**
 * Which weight of cake to order.
 *
 * ## Only the weights this cake has
 *
 * The options come from `product_variants`, never from `CAKE_WEIGHTS_GRAMS`.
 * That constant is the catalogue-wide vocabulary of weights the bakehouse *can*
 * produce; a cake offers a weight only by having a variant row for it. Showing
 * the full list and disabling the rest would advertise sizes that do not exist.
 *
 * ## Prices are per variant, never multiplied
 *
 * Each row shows its own stored price. A 2 kg cake is not twice the price of a
 * 1 kg one — ingredients do not scale linearly and neither does the work — so
 * no price here is ever derived from another.
 *
 * A variant with no stock stays visible but disabled, so a customer can see the
 * size exists and is simply unavailable today rather than wondering whether the
 * bakehouse makes it at all.
 */
export function CakeWeightSelector({
  variants,
  value,
  onChange,
  currency,
  flavourDeltaCents = 0,
  name,
  error,
  className,
}: CakeWeightSelectorProps) {
  const available = variants.filter((variant) => variant.isActive)

  if (available.length === 0) {
    return (
      <p className="cake-options__empty">
        No sizes are available for this cake right now. Please check back soon.
      </p>
    )
  }

  return (
    <RadioGroup
      label="Weight"
      required
      hint="Each size is priced individually."
      {...(error !== undefined ? { error } : {})}
      className={['cake-options', className].filter(Boolean).join(' ')}
    >
      {available.map((variant) => {
        const soldOut = variant.stock <= 0
        const price = Math.max(0, variant.priceCents + flavourDeltaCents)

        return (
          <Radio
            key={variant.id}
            name={name}
            value={variant.id}
            checked={value === variant.id}
            disabled={soldOut}
            onChange={() => {
              onChange(variant.id)
            }}
            label={
              <span className="cake-options__row">
                <span className="cake-options__name">{formatWeight(variant.weightGrams)}</span>
                <span className="cake-options__price">
                  {soldOut ? 'Sold out' : formatMoney(price, currency)}
                </span>
              </span>
            }
          />
        )
      })}
    </RadioGroup>
  )
}
