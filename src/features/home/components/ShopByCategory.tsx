import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Section } from '@/components/layout/Section'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import { CategoryCard } from '@/features/categories/components/CategoryCard'
import { useCategories } from '@/features/categories/api/queries'

import './shop-by-category.css'

/**
 * "Shop by Category" — the five categories, read through the repository rather
 * than hard-coded here, so the section is already wired for Appwrite.
 */
export function ShopByCategory() {
  const { data, error, isPending, isError, isSuccess } = useCategories()

  return (
    <Section
      title="Shop by Category"
      description="Five things we make well, baked fresh to order."
      action={
        <Link to="/shop" className="category-section__all">
          View everything
        </Link>
      }
    >
      {isPending ? (
        <SkeletonGroup label="Loading categories" className="category-grid">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="category-grid__skeleton">
              <Skeleton shape="rect" radius="card" className="category-grid__skeleton-media" />
              <Skeleton shape="text" width="60%" />
            </div>
          ))}
        </SkeletonGroup>
      ) : null}

      {isError ? (
        <ErrorState
          bare
          size="sm"
          error={error}
          title="We couldn't load the categories"
          description="Please refresh the page — everything is still in the oven."
          showHomeLink={false}
        />
      ) : null}

      {isSuccess ? (
        <ul className="category-grid" role="list">
          {data.map((category) => (
            <li key={category.id}>
              <CategoryCard category={category} />
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  )
}
