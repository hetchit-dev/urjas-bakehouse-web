import { Radio, RadioGroup } from '@/components/ui'
import { formatMoney } from '@/lib/format/money'
import type { ResolvedFlavour } from '../types'

import './cake-options.css'

interface CakeFlavourSelectorProps {
  /** The flavours this cake offers, from `product_flavours`. */
  flavours: readonly ResolvedFlavour[]
  /** Selected `cake_flavours.$id`, or null when nothing is chosen yet. */
  value: string | null
  onChange: (flavourId: string) => void
  currency: string
  name: string
  error?: string
  className?: string
}

/**
 * Which flavour of cake to order.
 *
 * ## Only the flavours this cake offers
 *
 * Driven by `product_flavours`, the join between a cake and the shared flavour
 * library — not by the library itself. A pistachio flavour existing in the
 * catalogue does not mean every cake can be made with it.
 *
 * The surcharge belongs to the *pairing*, not to the flavour, which is why it
 * lives on the join row: pistachio may add $4 on one cake and $8 on another.
 * A zero delta shows nothing rather than "+$0.00", which reads as a fee.
 *
 * Flavours marked `isDefault` sort first. They are not pre-selected — the
 * choice is required, and a cake quietly defaulting to vanilla is a cake
 * somebody did not mean to order.
 */
export function CakeFlavourSelector({
  flavours,
  value,
  onChange,
  currency,
  name,
  error,
  className,
}: CakeFlavourSelectorProps) {
  if (flavours.length === 0) return null

  const ordered = [...flavours].sort((a, b) => Number(b.isDefault) - Number(a.isDefault))

  return (
    <RadioGroup
      label="Flavour"
      required
      {...(error !== undefined ? { error } : {})}
      className={['cake-options', className].filter(Boolean).join(' ')}
    >
      {ordered.map((flavour) => (
        <Radio
          key={flavour.flavourId}
          name={name}
          value={flavour.flavourId}
          checked={value === flavour.flavourId}
          onChange={() => {
            onChange(flavour.flavourId)
          }}
          {...(flavour.description !== undefined ? { description: flavour.description } : {})}
          label={
            <span className="cake-options__row">
              <span className="cake-options__name">{flavour.name}</span>
              {flavour.priceDeltaCents !== 0 ? (
                <span className="cake-options__price">
                  {flavour.priceDeltaCents > 0 ? '+' : '−'}
                  {formatMoney(Math.abs(flavour.priceDeltaCents), currency)}
                </span>
              ) : null}
            </span>
          }
        />
      ))}
    </RadioGroup>
  )
}
