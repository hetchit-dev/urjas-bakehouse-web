import type { ProductSummary } from '../types'

/**
 * TEMPORARY DEVELOPMENT FIXTURES.
 *
 * These are placeholders so the homepage can be built and reviewed before the
 * catalogue exists in Appwrite. Nothing here is confirmed:
 *
 * - **Prices are illustrative**, taken from the mockup in
 *   `Assets/Website plan.png`. They are not approved retail prices.
 * - Stock levels are invented to exercise the availability states.
 * - No product has photography yet, so `imageFileId` is absent everywhere and
 *   every card falls back to the branded placeholder.
 *
 * This file is deleted once `appwriteProductRepository` is wired up. Nothing
 * outside `productRepository.ts` should import it.
 */
export const DEVELOPMENT_PRODUCTS: readonly ProductSummary[] = [
  {
    id: 'dev-kunafa-pistachio-cheesecake',
    slug: 'kunafa-pistachio-cheesecake',
    name: 'Kunafa Pistachio Cheesecake',
    categoryName: 'Cheesecakes',
    categorySlug: 'cheesecakes',
    type: 'standard',
    priceCents: 4200,
    currency: 'CAD',
    availability: 'in_stock',
    badges: ['best_seller', 'handmade', 'no_preservatives'],
    imageAlt: 'Kunafa Pistachio Cheesecake',
  },
  {
    id: 'dev-chocolate-truffle-cupcake',
    slug: 'chocolate-truffle-cupcake',
    name: 'Chocolate Truffle Cupcake',
    categoryName: 'Cupcakes',
    categorySlug: 'cupcakes',
    type: 'standard',
    priceCents: 500,
    currency: 'CAD',
    availability: 'low_stock',
    badges: ['best_seller', 'eggless'],
    imageAlt: 'Chocolate Truffle Cupcake',
  },
  {
    id: 'dev-chocolate-walnut-brownie',
    slug: 'chocolate-walnut-brownie-with-nutella',
    name: 'Chocolate Walnut Brownie with Nutella',
    categoryName: 'Brownies',
    categorySlug: 'brownies',
    type: 'standard',
    priceCents: 350,
    currency: 'CAD',
    availability: 'in_stock',
    badges: ['best_seller', 'handmade'],
    imageAlt: 'Chocolate Walnut Brownie with Nutella',
  },
  {
    id: 'dev-lotus-biscoff-cheesecake',
    slug: 'lotus-biscoff-cheesecake',
    name: 'Lotus Biscoff Cheesecake',
    categoryName: 'Cheesecakes',
    categorySlug: 'cheesecakes',
    type: 'standard',
    priceCents: 3800,
    currency: 'CAD',
    availability: 'in_stock',
    badges: ['handmade', 'no_preservatives'],
    imageAlt: 'Lotus Biscoff Cheesecake',
  },
  {
    id: 'dev-blueberry-cheesecake',
    slug: 'blueberry-cheesecake',
    name: 'Blueberry Cheesecake',
    categoryName: 'Cheesecakes',
    categorySlug: 'cheesecakes',
    type: 'standard',
    priceCents: 3800,
    currency: 'CAD',
    availability: 'in_stock',
    badges: ['eggless', 'handmade'],
    imageAlt: 'Blueberry Cheesecake',
  },
  {
    id: 'dev-mango-cheesecake',
    slug: 'mango-cheesecake',
    name: 'Mango Cheesecake',
    categoryName: 'Cheesecakes',
    categorySlug: 'cheesecakes',
    type: 'standard',
    priceCents: 3800,
    currency: 'CAD',
    availability: 'sold_out',
    badges: ['eggless', 'no_preservatives'],
    imageAlt: 'Mango Cheesecake',
  },
  {
    id: 'dev-birthday-celebration-cake',
    slug: 'birthday-celebration-cake',
    name: 'Birthday Celebration Cake',
    categoryName: 'Cakes',
    categorySlug: 'cakes',
    type: 'customizable',
    priceCents: 4800,
    currency: 'CAD',
    availability: 'in_stock',
    badges: ['handmade', 'pickup_only'],
    imageAlt: 'Birthday Celebration Cake',
  },
]
