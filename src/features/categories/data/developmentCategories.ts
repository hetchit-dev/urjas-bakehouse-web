import type { Category } from '../types'

/**
 * TEMPORARY DEVELOPMENT FIXTURES.
 *
 * The five categories from `Assets/Website plan.png`, so the homepage can be
 * built before the `categories` collection exists. No category has artwork yet,
 * so every card renders the branded placeholder.
 *
 * Deleted once `appwriteCategoryRepository` is wired up. Nothing outside
 * `categoryRepository.ts` should import it.
 */
export const DEVELOPMENT_CATEGORIES: readonly Category[] = [
  {
    id: 'dev-cheesecakes',
    name: 'Cheesecakes',
    slug: 'cheesecakes',
    description: 'Rich, slow-set and finished by hand',
    imageAlt: "Cheesecakes from Urja's Bakehouse",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'dev-brownies',
    name: 'Brownies',
    slug: 'brownies',
    description: 'Fudgy centres, crackled tops',
    imageAlt: "Brownies from Urja's Bakehouse",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'dev-gift-hampers',
    name: 'Gift Hampers',
    slug: 'gift-hampers',
    description: 'Boxed up for someone lovely',
    imageAlt: "Gift hampers from Urja's Bakehouse",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'dev-cupcakes',
    name: 'Cupcakes',
    slug: 'cupcakes',
    description: 'Small batch, piped to order',
    imageAlt: "Cupcakes from Urja's Bakehouse",
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'dev-cakes',
    name: 'Cakes',
    slug: 'cakes',
    description: 'Custom celebration cakes',
    imageAlt: "Celebration cakes from Urja's Bakehouse",
    sortOrder: 5,
    isActive: true,
  },
]
