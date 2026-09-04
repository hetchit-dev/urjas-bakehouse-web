import type { ComponentType } from 'react'

import {
  BoxesIcon,
  CakeIcon,
  DocumentIcon,
  GridIcon,
  ReceiptIcon,
  SparkleIcon,
  SettingsIcon,
  TagIcon,
} from '@/components/icons'

/**
 * The admin panel's navigation, defined once and rendered by both the desktop
 * sidebar and the mobile drawer.
 *
 * Two copies of a nav list is two lists that drift, and the one that drifts is
 * always the one on the smaller screen — the one nobody reviews.
 *
 * ## Why it is grouped
 *
 * Seven flat links make somebody read all seven to find one. Grouped by the job
 * being done, most trips end after reading one heading: an order problem is
 * under Operations, a price change is under Catalogue. The groups also give the
 * panel somewhere obvious to grow, which a flat list does not.
 *
 * `Logout` is deliberately **not** here. It is an action, not a destination —
 * putting it in a list of pages invites a mis-click that ends the session, and
 * it belongs with the account it ends. It lives in the sidebar footer and the
 * drawer footer instead.
 */

interface AdminNavItem {
  label: string
  to: string
  /** Only match this exact path, not its children. */
  end?: boolean
  icon: ComponentType<{ className?: string }>
  /** One line naming what the screen is for. Used by the mobile drawer. */
  description: string
}

export interface AdminNavGroup {
  /** Small-caps heading above the group. */
  heading: string
  items: readonly AdminNavItem[]
}

export const ADMIN_NAV: readonly AdminNavGroup[] = [
  {
    heading: 'Operations',
    items: [
      {
        label: 'Dashboard',
        to: '/admin',
        end: true,
        icon: GridIcon,
        description: "Today at a glance",
      },
      {
        label: 'Orders',
        to: '/admin/orders',
        icon: ReceiptIcon,
        description: 'The pickup queue',
      },
    ],
  },
  {
    heading: 'Catalogue',
    items: [
      {
        label: 'Products',
        to: '/admin/products',
        icon: CakeIcon,
        description: 'Everything for sale',
      },
      {
        label: 'Categories',
        to: '/admin/categories',
        icon: TagIcon,
        description: 'How the shop is grouped',
      },
      {
        label: 'Flavours',
        to: '/admin/flavours',
        icon: SparkleIcon,
        description: 'The shared cake-flavour library',
      },
      {
        label: 'Inventory',
        to: '/admin/inventory',
        icon: BoxesIcon,
        description: 'Stock and availability',
      },
    ],
  },
  {
    heading: 'Site',
    items: [
      {
        label: 'Content',
        to: '/admin/content',
        icon: DocumentIcon,
        description: 'Pages, banners and testimonials',
      },
      {
        label: 'Settings',
        to: '/admin/settings',
        icon: SettingsIcon,
        description: 'Pickup hours and shop details',
      },
    ],
  },
]

/** Every item, flattened — for lookups that do not care about the grouping. */
export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = ADMIN_NAV.flatMap((group) => group.items)

/**
 * The navigation entry matching a pathname, longest path first so
 * `/admin/orders/123` resolves to Orders rather than to Dashboard.
 */
export function findAdminNavItem(pathname: string): AdminNavItem | undefined {
  return [...ADMIN_NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.end === true ? pathname === item.to : pathname.startsWith(item.to)))
}
