/**
 * Navigation structure, defined once and shared by the desktop header, the
 * mobile drawer and the footer.
 *
 * Keeping it here means the three can never drift apart, and the category list
 * has a single place to change when it moves to the CMS.
 */

export interface NavItem {
  label: string
  to: string
  /** Only match this exact path, not its children. */
  end?: boolean
}

/** Primary navigation, in the order the header shows it. */
export const PRIMARY_NAV: readonly NavItem[] = [
  { label: 'Home', to: '/', end: true },
  { label: 'Shop', to: '/shop' },
  { label: 'Cakes', to: '/cakes' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

/**
 * Product categories. These mirror the `categories` collection and will be
 * loaded from it once the catalogue is wired up; until then the list matches
 * the five categories in the website plan.
 */
export const SHOP_NAV: readonly NavItem[] = [
  { label: 'Cheesecakes', to: '/shop/cheesecakes' },
  { label: 'Brownies', to: '/shop/brownies' },
  { label: 'Cupcakes', to: '/shop/cupcakes' },
  { label: 'Gift Hampers', to: '/shop/gift-hampers' },
  { label: 'Cakes', to: '/shop/cakes' },
]

export const INFORMATION_NAV: readonly NavItem[] = [
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Pickup Information', to: '/pickup' },
]

export const HELP_NAV: readonly NavItem[] = [
  { label: 'FAQ', to: '/faq' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
]
