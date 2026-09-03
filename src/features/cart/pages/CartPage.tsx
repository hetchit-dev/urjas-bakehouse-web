import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { CartLineItem } from '../components/CartLineItem'
import { CartSummary } from '../components/CartSummary'
import { cartActions, useCartCount, useCartLines, useCartSubtotal } from '../hooks/useCart'

import './cart-page.css'

/**
 * `/cart` — the full cart.
 *
 * The same lines and summary as the drawer, in a two-column layout with room to
 * read the configuration of each cake. Sharing `CartLineItem` and `CartSummary`
 * with the drawer is what stops the two views from ever disagreeing.
 *
 * There is no loading state: the cart is local. It hydrates from localStorage
 * in an effect on first mount, so an empty first paint is genuinely "no cart
 * yet" rather than "still loading".
 */
export function CartPage() {
  const lines = useCartLines()
  const count = useCartCount()
  const subtotal = useCartSubtotal()

  const currency = lines[0]?.currency

  return (
    <Container className="cart-page">
      <Breadcrumbs
        className="cart-page__crumbs"
        items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]}
      />

      <h1 className="cart-page__title">Your cart</h1>

      {lines.length === 0 ? (
        <EmptyState
          bordered
          size="lg"
          title="Your cart is empty"
          description="Nothing in here yet. Have a look at what came out of the oven this week."
          action={
            <Link to="/shop" className={buttonClassName({ variant: 'primary' })}>
              Browse the shop
            </Link>
          }
        />
      ) : (
        <div className="cart-page__layout">
          <section className="cart-page__lines" aria-label="Items in your cart">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} />
            ))}

            <div className="cart-page__actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  cartActions.clear()
                }}
              >
                Clear cart
              </Button>
            </div>
          </section>

          <aside className="cart-page__aside">
            <CartSummary
              subtotalCents={subtotal}
              itemCount={count}
              {...(currency !== undefined ? { currency } : {})}
            />
          </aside>
        </div>
      )}
    </Container>
  )
}
