import { useFormContext, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'

import { Input } from '@/components/ui'
import type { CakeFlavour } from '../../types'
import type { ProductFormInput } from '../../adminSchema'

import './cake-rows.css'

interface CakeFlavourRowsProps {
  /** The whole library, so every flavour appears with a tick box. */
  library: readonly CakeFlavour[]
  disabled: boolean
  groupError?: string | undefined
  deltaErrors: Record<number, string>
  currency: string
}

/**
 * Which flavours this cake offers, and what each costs on it.
 *
 * ## The surcharge belongs to the pairing
 *
 * Pistachio may add $4 to a small cake and $8 to a large one, so the amount is
 * per cake rather than a property of the flavour. That is why this is a join
 * row and not a multi-select, and why nothing here forces two cakes to agree on
 * either the list or the prices.
 *
 * ## One flavour is offered first
 *
 * The default is a radio, not a checkbox, because the storefront preselects it:
 * two defaults would make the preselection arbitrary, and none would open the
 * configurator on nothing. Choosing a new default clears the old one without
 * anybody having to untick it.
 *
 * ## Retired flavours still show
 *
 * A flavour retired in the library is still listed here if this cake offers it,
 * marked as retired. Hiding it would make a cake's own settings unexplainable —
 * an option would simply be missing, with nowhere to look.
 */
export function CakeFlavourRows({
  library,
  disabled,
  groupError,
  deltaErrors,
  currency,
}: CakeFlavourRowsProps) {
  const { register, control, setValue } = useFormContext<ProductFormInput>()
  const rows = useWatch({ control, name: 'flavours' })

  if (library.length === 0) {
    return (
      <p className="cake-rows__empty">
        There are no cake flavours yet. Add them to the{' '}
        <Link to="/admin/flavours">flavour library</Link> and they will appear here for every
        cake to choose from.
      </p>
    )
  }

  return (
    <div className="cake-rows">
      {groupError ? (
        <p className="cake-rows__error" role="alert">
          {groupError}
        </p>
      ) : null}

      <table className="cake-rows__table">
        <caption className="cake-rows__caption">
          Flavours this cake offers. The surcharge applies to this cake only.
        </caption>
        <thead>
          <tr>
            <th scope="col">Offer</th>
            <th scope="col">Flavour</th>
            <th scope="col">Surcharge ({currency})</th>
            <th scope="col">First choice</th>
            <th scope="col">Available</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row, index) => {
            const flavour = library.find((candidate) => candidate.id === row.flavourId)
            if (!flavour) return null

            const offered = row.offered

            return (
              <tr key={row.flavourId} className={offered ? 'cake-rows__row--on' : undefined}>
                <td>
                  <input
                    type="checkbox"
                    disabled={disabled}
                    aria-label={`Offer ${flavour.name}`}
                    {...register(`flavours.${index}.offered` as const)}
                  />
                </td>

                <th scope="row" className="cake-rows__flavour">
                  {flavour.name}
                  {flavour.isActive ? null : (
                    <span className="cake-rows__retired"> — retired</span>
                  )}
                </th>

                <td>
                  <Input
                    label={`Surcharge for ${flavour.name}`}
                    hideLabel
                    size="sm"
                    inputMode="decimal"
                    placeholder="0"
                    disabled={disabled || !offered}
                    {...register(`flavours.${index}.priceDelta` as const)}
                    {...(deltaErrors[index] !== undefined ? { error: deltaErrors[index] } : {})}
                  />
                </td>

                <td>
                  {/*
                    A radio in name only — React Hook Form registers each row's
                    `isDefault` separately, so choosing one has to clear the
                    others by hand. A native radio group would need one shared
                    name across rows, which does not survive the array paths.
                  */}
                  <input
                    type="radio"
                    name="cake-default-flavour"
                    checked={row.isDefault}
                    disabled={disabled || !offered}
                    aria-label={`${flavour.name} is offered first`}
                    onChange={() => {
                      (rows ?? []).forEach((_, otherIndex) => {
                        setValue(`flavours.${otherIndex}.isDefault`, otherIndex === index, {
                          shouldValidate: false,
                        })
                      })
                    }}
                  />
                </td>

                <td>
                  <input
                    type="checkbox"
                    disabled={disabled || !offered}
                    aria-label={`${flavour.name} is available to order`}
                    {...register(`flavours.${index}.isActive` as const)}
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
