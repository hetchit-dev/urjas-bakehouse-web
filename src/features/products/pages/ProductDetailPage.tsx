import { useParams } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { NotFound } from '@/components/feedback/NotFound'
import { Container } from '@/components/layout/Container'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import { useProductDetail } from '../api/queries'
import { ProductDetail } from '../components/ProductDetail'

import '../components/product-detail.css'

/**
 * A skeleton shaped like the real page.
 *
 * Matching the gallery's square and the panel's stack means the layout does not
 * jump when the product arrives — a spinner in the middle of an empty page
 * would reflow everything the moment it resolved.
 */
function ProductDetailSkeleton() {
  return (
    <Container className="product-detail">
      <SkeletonGroup label="Loading product">
        <Skeleton shape="text" width="40%" />
        <div className="product-detail__layout" style={{ marginTop: 'var(--space-6)' }}>
          <Skeleton shape="rect" radius="card" className="product-detail__skeleton-media" />
          <div className="product-detail__panel">
            <Skeleton shape="text" width="30%" />
            <Skeleton shape="text" lines={2} />
            <Skeleton shape="text" width="45%" />
            <Skeleton shape="rect" radius="card" height="9rem" />
          </div>
        </div>
      </SkeletonGroup>
    </Container>
  )
}

/**
 * `/product/:slug`.
 *
 * Owns the three states the presentational component deliberately does not:
 * loading, failure, and "no such product".
 *
 * The distinction that matters is between a **missing** product and a **failed
 * request**. A slug nobody recognises is a 404 — the page genuinely does not
 * exist, and offering "try again" would be a lie. A request that fell over is
 * an error with a retry, because trying again is exactly the right move. The
 * repository returns `null` for the first and throws for the second, which is
 * what keeps them apart here.
 */
export function ProductDetailPage() {
  const { slug } = useParams()
  const { data, error, isPending, isError } = useProductDetail(slug)

  if (isPending) return <ProductDetailSkeleton />

  if (isError) {
    return (
      <Container>
        <ErrorState
          error={error}
          bare
          title="We couldn't load this product"
          description="Something went wrong on the way to the counter. Please try again."
          showHomeLink
        />
      </Container>
    )
  }

  if (data === null) return <NotFound />

  return <ProductDetail product={data} />
}
