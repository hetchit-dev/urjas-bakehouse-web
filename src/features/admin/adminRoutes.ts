import type { RouteObject } from 'react-router-dom'

/**
 * The admin panel's routes.
 *
 * Every screen is loaded through React Router's `lazy`, so no admin code is in
 * the bundle a customer downloads. That is tidiness rather than secrecy — the
 * chunks hold no data, and everything they would display is protected by
 * Appwrite's permissions — but the storefront should not carry a panel that
 * almost nobody who visits it can open.
 *
 * The routes live here rather than in `app/router.tsx` so that adding an admin
 * screen is a change inside the admin feature. The router only needs to know
 * that the subtree exists.
 */
export const adminRoutes: RouteObject[] = [
  {
    index: true,
    lazy: async () => {
      const { AdminDashboardPage } = await import('./pages/AdminDashboardPage')
      return { Component: AdminDashboardPage }
    },
  },
  {
    path: 'orders',
    lazy: async () => {
      const { AdminOrdersPage } = await import('./pages/AdminOrdersPage')
      return { Component: AdminOrdersPage }
    },
  },
  {
    path: 'products',
    lazy: async () => {
      const { AdminProductsPage } = await import('./pages/AdminProductsPage')
      return { Component: AdminProductsPage }
    },
  },
  {
    // Before `:productId`, so "new" is not read as an id.
    path: 'products/new',
    lazy: async () => {
      const { AdminProductNewPage } = await import('./pages/AdminProductNewPage')
      return { Component: AdminProductNewPage }
    },
  },
  {
    path: 'products/:productId',
    lazy: async () => {
      const { AdminProductEditPage } = await import('./pages/AdminProductEditPage')
      return { Component: AdminProductEditPage }
    },
  },
  {
    path: 'categories',
    lazy: async () => {
      const { AdminCategoriesPage } = await import('./pages/AdminCategoriesPage')
      return { Component: AdminCategoriesPage }
    },
  },
  {
    path: 'flavours',
    lazy: async () => {
      const { AdminFlavoursPage } = await import('./pages/AdminFlavoursPage')
      return { Component: AdminFlavoursPage }
    },
  },
  {
    path: 'inventory',
    lazy: async () => {
      const { AdminInventoryPage } = await import('./pages/AdminInventoryPage')
      return { Component: AdminInventoryPage }
    },
  },
  {
    path: 'content',
    lazy: async () => {
      const { AdminContentPage } = await import('./pages/AdminContentPage')
      return { Component: AdminContentPage }
    },
  },
  {
    path: 'settings',
    lazy: async () => {
      const { AdminSettingsPage } = await import('./pages/AdminSettingsPage')
      return { Component: AdminSettingsPage }
    },
  },
  {
    // Without this, an unknown /admin path has no matching child and the data
    // router raises a route error instead of showing a 404.
    path: '*',
    lazy: async () => {
      const { AdminNotFoundPage } = await import('./pages/AdminNotFoundPage')
      return { Component: AdminNotFoundPage }
    },
  },
]
