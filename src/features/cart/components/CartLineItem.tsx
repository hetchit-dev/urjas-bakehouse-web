import { Link } from 'react-router-dom'

import { ProductImage } from '@/components/media'
import { IconButton } from '@/components/ui'
import { CloseIcon } from '@/components/icons'
import { formatWeight } from '@/features/products/types'
import { formatMoney } from '@/lib/format/money'
import { cartActions } from '../hooks/useCart'
import { selectLineTotalCents } from '../store'
import type { CartLine } from '../types'

import './cart-line-item.css'

interface CartLineItemProps {
  line: CartLine
  /** Tighter layout for the drawer, where horizontal space is scarce. */
  compact?: boolean
}

/**
 * One line of the cart, shared by the drawer and the `/cart` page.
 *
 * One component for both so the two can never disagree about what a line says —
 * a cake showing its flavour in the drawer but not on the cart page would be
 * exactly the kind of drift that makes a customer distrust the total.
 *
 * ## The configuration is the point
 *
 * For a cake, the weight, flavour and message are not decoration: they are what
 * distinguishes this line from the identical-looking one below it. They are
 * rendered as a description list so the pairing of label and value survives for
 * a screen reader, rather than as a run-on string.
 */
export function CartLineItem({ line, compact = false }: CartLineItemProps) {
  const { options } = line
  const lineTotal = selectLineTotalCents(line)

  const details: { label: string; value: string }[] = []
  if (options.weightGrams !== undefined) {
    details.push({ label: 'Weight', value: formatWeight(options.weightGrams) })
  }
  if (options.flavourName !== undefined) {
    details.push({ label: 'Flavour', value: options.flavourName })
  }
  if (options.message !== undefined) {
    details.push({ label: 'Message', value: `“${options.message}”` })
  }

  return (
    <article className={['cart-line', compact ? 'cart-line--compact' : null].filter(Boolean).join(' ')}>
      <Link to={`/product/${line.slug}`} className="cart-line__media" tabIndex={-1} aria-hidden="true">
        <ProductImage
          {...(line.imageFileId !== undefined ? { fileId: line.imageFileId } : {})}
          alt={line.imageAlt}
          ratio="square"
          rounded="md"
          maxWidth={200}
          sizes="96px"
          placeholderLabel={false}
        />
      </Link>

      <div className="cart-line__body">
        <h3 className="cart-line__name">
          <Link to={`/product/${line.slug}`}>{line.name}</Link>
        </h3>

        {details.length > 0 ? (
          <dl className="cart-line__details">
            {details.map((detail) => (
              <div key={detail.label} className="cart-line__detail">
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <p className="cart-line__unit">
          {formatMoney(line.unitPriceCents, line.currency)} each
        </p>

        <div className="cart-line__controls">
          <div className="cart-line__quantity" role="group" aria-label={`Quantity for ${line.name}`}>
            <button
              type="button"
              className="cart-line__step"
              onClick={() => {
                cartActions.decrease(line.id)
              }}
              aria-label={
                line.quantity === 1
                  ? `Remove ${line.name} from your cart`
                  : `Decrease quantity of ${line.name}`
              }
            >
              <span aria-hidden="true">−</span>
            </button>

            {/*
              Not an input. The quantity is announced as text and changed by the
              two buttons, which keeps one control per action — a spin button
              that also has plus and minus gives a screen reader three ways to
              do the same thing.
            */}
            <output className="cart-line__count">{line.quantity}</output>

            <button
              type="button"
              className="cart-line__step"
              onClick={() => {
                cartActions.increase(line.id)
              }}
              aria-label={`Increase quantity of ${line.name}`}
            >
              <span aria-hidden="true">+</span>
            </button>
          </div>

          <p className="cart-line__total">{formatMoney(lineTotal, line.currency)}</p>
        </div>
      </div>

      <IconButton
        label={`Remove ${line.name} from your cart`}
        variant="ghost"
        size="sm"
        className="cart-line__remove"
        onClick={() => {
          cartActions.remove(line.id)
        }}
      >
        <CloseIcon />
      </IconButton>
    </article>
  )
}
