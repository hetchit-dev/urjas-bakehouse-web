import { CatalogView } from '../components/CatalogView'

/**
 * `/shop` — the whole counter.
 *
 * Everything but the heading and the breadcrumb trail lives in `CatalogView`,
 * which `/shop/:category` also renders.
 */
export function ShopPage() {
  return (
    <CatalogView
      heading="The whole counter"
      eyebrow="Shop"
      description="Everything we bake, all in one place. Made in small batches for pickup."
      breadcrumbs={[
        { label: 'Home', to: '/' },
        { label: 'Shop' },
      ]}
    />
  )
}
