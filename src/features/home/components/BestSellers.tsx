import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Section } from '@/components/layout/Section'
import { useBestSellers } from '@/features/products/api/queries'
import { ProductGrid } from '@/features/products/components/ProductGrid'

/**
 * "Best Sellers" — the products customers order most.
 *
 * Derived from the shared catalogue query, so this section costs no request of
 * its own — the homepage, the shop and the category pages all read one cached
 * list.
 */
export function BestSellers() {
  const { data, error, isPending, isError } = useBestSellers(3)

  if (isError) {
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
        loading={isPending}
        skeletonCount={3}
        columns={3}
      />
    </Section>
  )
}
