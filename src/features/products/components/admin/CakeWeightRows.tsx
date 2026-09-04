import { useFormContext, useWatch } from 'react-hook-form'

import { Input } from '@/components/ui'
import { formatWeight } from '../../types'
import type { ProductFormInput } from '../../adminSchema'

import './cake-rows.css'

interface CakeWeightRowsProps {
  disabled: boolean
  /** Message for the whole group, e.g. "choose at least one weight". */
  groupError?: string | undefined
  /** Per-row price messages, keyed by row index. */
  priceErrors: Record<number, string>
  trackStock: boolean
}

/**
 * The eight weights, each with its own price, SKU, stock and switch.
 *
 * ## Every weight is listed; none is assumed
 *
 * All eight rows are always on screen, and the tick box is what makes one a
 * real `product_variants` row. A cake offering only 1 kg and 2 kg is the normal
 * case, not a special one — nothing here pushes towards offering all of them,
 * and no two cakes are made to agree.
 *
 * ## Prices are typed, never multiplied
 *
 * Each weight carries its own price because a 2 kg cake is not twice the price
 * of a 1 kg one — the ingredients scale, the labour does not. There is
 * deliberately no "calculate from" control: it would be wrong more often than
 * right, and quietly.
 *
 * ## The rows stay mounted
 *
 * Unticking a weight disables its inputs rather than removing them, so what was
 * typed is still there if it is ticked again — and so React Hook Form is not
 * rebuilding a field array on every click.
 */
export function CakeWeightRows({
  disabled,
  groupError,
  priceErrors,
  trackStock,
}: CakeWeightRowsProps) {
  const { register, control } = useFormContext<ProductFormInput>()
  const rows = useWatch({ control, name: 'variants' })

  return (
    <div className="cake-rows">
      {groupError ? (
        <p className="cake-rows__error" role="alert">
          {groupError}
        </p>
      ) : null}

      <table className="cake-rows__table">
        <caption className="cake-rows__caption">
          Weights offered for this cake. Tick a weight to offer it, then give it its own price.
        </caption>
        <thead>
          <tr>
            <th scope="col">Offer</th>
            <th scope="col">Weight</th>
            <th scope="col">Price</th>
            <th scope="col">SKU</th>
            {trackStock ? <th scope="col">Stock</th> : null}
            <th scope="col">Available</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row, index) => {
            const offered = row.offered
            const weight = formatWeight(row.weightGrams)

            return (
              <tr key={row.weightGrams} className={offered ? 'cake-rows__row--on' : undefined}>
                <td>
                  <input
                    type="checkbox"
                    disabled={disabled}
                    aria-label={`Offer ${weight}`}
                    {...register(`variants.${index}.offered` as const)}
                  />
                </td>

                <th scope="row" className="cake-rows__weight">
                  {weight}
                </th>

                <td>
                  <Input
                    label={`Price for ${weight}`}
                    hideLabel
                    size="sm"
                    inputMode="decimal"
                    placeholder="48.00"
                    disabled={disabled || !offered}
                    {...register(`variants.${index}.price` as const)}
                    {...(priceErrors[index] !== undefined ? { error: priceErrors[index] } : {})}
                  />
                </td>

                <td>
                  <Input
                    label={`SKU for ${weight}`}
                    hideLabel
                    size="sm"
                    disabled={disabled || !offered}
                    {...register(`variants.${index}.sku` as const)}
                  />
                </td>

                {trackStock ? (
                  <td>
                    <Input
                      label={`Stock for ${weight}`}
                      hideLabel
                      size="sm"
                      inputMode="numeric"
                      disabled={disabled || !offered}
                      {...register(`variants.${index}.stock` as const)}
                    />
                  </td>
                ) : null}

                <td>
                  <input
                    type="checkbox"
                    disabled={disabled || !offered}
                    aria-label={`${weight} is available to order`}
                    {...register(`variants.${index}.isActive` as const)}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
