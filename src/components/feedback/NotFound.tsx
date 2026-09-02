import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/Container'

import './not-found.css'

/**
 * 404 page. Rendered by the catch-all route and by the router error boundary
 * when a loader throws a 404 response.
 */
export function NotFound() {
  return (
    <Container width="narrow">
      <div className="not-found">
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="not-found__title">We couldn&rsquo;t find that page</h1>
        <p className="not-found__description">
          The link may be out of date, or the treat you&rsquo;re after has sold out. Have a look
          around the shop instead.
        </p>
        <div className="not-found__actions">
          <Link to="/shop" className="not-found__button">
            Browse the shop
          </Link>
          <Link to="/" className="not-found__link">
            Back to home
          </Link>
        </div>
      </div>
    </Container>
  )
}
