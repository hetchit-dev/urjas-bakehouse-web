import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Section } from '@/components/layout/Section'
import { productRepository } from '@/features/products/api/productRepository'
import { ProductGrid } from '@/features/products/components/ProductGrid'
import { useAsyncData } from '@/lib/useAsyncData'

// Stable identity — see the note on useAsyncData.
const loadBestSellers = () => productRepository.listBestSellers(3)

/**
 * "Best Sellers" — the products customers order most.
 *
 * Data comes from the repository, so when the Appwrite implementation replaces
 * the fixtures this component does not change at all.
 */
export function BestSellers() {
  const { status, data, error } = useAsyncData(loadBestSellers)

  if (status === 'error') {
    return (
      <Section title="Best Sellers" tone="surface">
        <ErrorState
          bare
          size="sm"
          error={error}
          title="We couldn't load our best sellers"
          description="Please refresh the page, or browse the full shop instead."
          showHomeLink={false}
        />
      </Section>
    )
  }

  return (
    <Section
      title="Best Sellers"
      eyebrow="Most loved"
      description="The ones that sell out first."
      tone="surface"
      action={
        <Link to="/shop" className="category-section__all">
          Shop all desserts
        </Link>
      }
    >
      <ProductGrid
        products={data ?? []}
        loading={status === 'loading'}
        skeletonCount={3}
        columns={3}
      />
    </Section>
  )
}
