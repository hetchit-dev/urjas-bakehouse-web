import type { RefObject } from 'react'
import { Link } from 'react-router-dom'

import { CloseIcon } from '@/components/icons'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Drawer } from '@/components/layout/Drawer'
import { Button, IconButton } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { cartActions, useCartCount, useCartLines, useCartSubtotal } from '../hooks/useCart'

import { CartLineItem } from './CartLineItem'
import { CartSummary } from './CartSummary'

import './cart-drawer.css'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  returnFocusTo?: RefObject<HTMLElement | null>
}

/**
 * The cart, slid in from the side.
 *
 * A convenience view, not a replacement for `/cart`: adding something should
 * not throw the customer out of the page they were browsing. It links through
 * to the full page for anyone who wants the roomier layout, and both render the
 * same `CartLineItem` and `CartSummary`, so they cannot show different totals.
 *
 * `closeOnNavigate` is off. The drawer's own links close it explicitly, and a
 * quantity change must not dismiss it — but more importantly a cart drawer that
 * vanished on any route change would be lost the moment a customer opened a
 * product from inside it.
 */
export function CartDrawer({ open, onClose, returnFocusTo }: CartDrawerProps) {
  const lines = useCartLines()
  const count = useCartCount()
  const subtotal = useCartSubtotal()

  const currency = lines[0]?.currency

  return (
    <Drawer
      open={open}
      onClose={onClose}
      label="Your cart"
      className="cart-drawer"
      {...(returnFocusTo ? { returnFocusTo } : {})}
    >
      <div className="cart-drawer__head">
        <h2 className="cart-drawer__title">
          Your cart
          {count > 0 ? <span className="cart-drawer__count">{count}</span> : null}
        </h2>
        <IconButton label="Close cart" variant="ghost" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </div>

      {lines.length === 0 ? (
        <div className="cart-drawer__empty">
          <EmptyState
            title="Your cart is empty"
            description="Nothing in here yet. The counter is just through there."
            action={
              <Link
                to="/shop"
                className={buttonClassName({ variant: 'primary' })}
                onClick={onClose}
              >
                Browse the shop
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="cart-drawer__lines">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} compact />
            ))}

            <Button
              variant="ghost"
              size="sm"
              className="cart-drawer__clear"
              onClick={() => {
                cartActions.clear()
              }}
            >
              Clear cart
            </Button>
          </div>

          <div className="cart-drawer__foot">
            <CartSummary
              compact
              subtotalCents={subtotal}
              itemCount={count}
              onContinue={onClose}
              {...(currency !== undefined ? { currency } : {})}
            />

            <Link to="/cart" className="cart-drawer__full-link" onClick={onClose}>
              View full cart
            </Link>
          </div>
        </>
      )}
    </Drawer>
  )
}
