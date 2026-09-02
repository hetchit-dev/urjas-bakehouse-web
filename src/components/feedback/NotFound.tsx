import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { buttonClassName } from '@/components/ui/buttonStyles'

import './state.css'
import './not-found.css'

/**
 * 404 page. Rendered by the catch-all route, and by the router error boundary
 * when a loader throws a 404 response.
 */
export function NotFound() {
  return (
    <Container width="narrow">
      <div className="state state--lg">
        <p className="not-found__code" aria-hidden="true">
          404
        </p>

        <h1 className="state__title">We couldn&rsquo;t find that page</h1>
        <p className="state__description">
          The link may be out of date, or the treat you&rsquo;re after has sold out. Have a look
          around the shop instead.
        </p>

        <div className="state__actions">
          <Link to="/shop" className={buttonClassName({ variant: 'primary' })}>
            Browse the shop
          </Link>
          <Link to="/" className={buttonClassName({ variant: 'ghost' })}>
            Back to home
          </Link>
        </div>
      </div>
    </Container>
  )
}
