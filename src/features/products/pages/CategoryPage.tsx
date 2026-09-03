import { useParams } from 'react-router-dom'

import { NotFound } from '@/components/feedback/NotFound'
import { useCategories } from '@/features/categories/api/queries'

import { CatalogView } from '../components/CatalogView'

/**
 * `/shop/:category` — the same listing, scoped to one category.
 *
 * The category record supplies the heading and description, so a category
 * renamed in the CMS renames its page too.
 *
 * A slug that matches no category renders the 404 page rather than an empty
 * grid: "we have no such category" and "this category is empty today" are
 * different statements, and showing the second for the first is misleading.
 * That check waits for the categories to load — until then the page shows its
 * normal loading state rather than flashing a 404 that is about to be wrong.
 */
export function CategoryPage() {
  const { category: slug } = useParams()
  const categories = useCategories()

  const category = categories.data?.find((item) => item.slug === slug)

  if (categories.isSuccess && category === undefined) {
    return <NotFound />
  }

  return (
    <CatalogView
      heading={category?.name ?? 'Loading…'}
      eyebrow="Shop"
      {...(category?.description !== undefined ? { description: category.description } : {})}
      categorySlug={slug}
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'Shop', to: '/shop' },
        { label: category?.name ?? 'Category' },
      ]}
    />
  )
}
