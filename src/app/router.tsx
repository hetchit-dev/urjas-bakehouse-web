import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'

import { NotFound } from '@/components/feedback/NotFound'
import { RouteErrorBoundary } from '@/components/feedback/RouteErrorBoundary'
import { AccountDashboardPage } from '@/features/account/pages/AccountDashboardPage'
import { OrderDetailPage } from '@/features/account/pages/OrderDetailPage'
import { OrdersPage } from '@/features/account/pages/OrdersPage'
import { ProfilePage } from '@/features/account/pages/ProfilePage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { RequireAdmin } from '@/features/auth/components/RequireAdmin'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { SignupPage } from '@/features/auth/pages/SignupPage'
import { CartPage } from '@/features/cart/pages/CartPage'
import { CheckoutPage } from '@/features/checkout/pages/CheckoutPage'
import { AboutPage } from '@/features/content/pages/AboutPage'
import { ContactPage } from '@/features/content/pages/ContactPage'
import { FaqPage } from '@/features/content/pages/FaqPage'
import { PickupInfoPage } from '@/features/content/pages/PickupInfoPage'
import { PrivacyPage } from '@/features/content/pages/PrivacyPage'
import { TermsPage } from '@/features/content/pages/TermsPage'
import { HomePage } from '@/features/home/pages/HomePage'
import { CakesPage } from '@/features/products/pages/CakesPage'
import { CategoryPage } from '@/features/products/pages/CategoryPage'
import { ProductDetailPage } from '@/features/products/pages/ProductDetailPage'
import { ShopPage } from '@/features/products/pages/ShopPage'

import { AccountLayout } from './layouts/AccountLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { RootLayout } from './layouts/RootLayout'

/**
 * The admin panel is lazily loaded so its code never reaches customers. The
 * Suspense boundary that covers it lives in AdminLayout.
 */
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)

/**
 * The design system gallery is a review surface, not a product page.
 *
 * The dynamic import sits *inside* the DEV branch on purpose. A top-level
 * `lazy(() => import(...))` would emit the chunk into the production build even
 * though the route was never registered; keeping it here lets the bundler drop
 * the branch, and the chunk with it, when DEV is statically false.
 */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'dev/design-system',
        lazy: async () => {
          const { DesignSystemPage } = await import('@/features/dev/pages/DesignSystemPage')
          return { Component: DesignSystemPage }
        },
      },
    ]
  : []

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },

      // Catalogue
      { path: 'shop', element: <ShopPage /> },
      { path: 'shop/:category', element: <CategoryPage /> },
      { path: 'product/:slug', element: <ProductDetailPage /> },
      { path: 'cakes', element: <CakesPage /> },

      // Content
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'pickup', element: <PickupInfoPage /> },
      { path: 'faq', element: <FaqPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'terms', element: <TermsPage /> },

      // Purchase
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },

      // Auth
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },

      /*
       * Signed-in customer area. RequireAuth wraps the layout rather than each
       * page, so a route added under /account is guarded by construction — a
       * guard you have to remember to add is a guard that eventually gets
       * forgotten.
       */
      {
        path: 'account',
        element: (
          <RequireAuth>
            <AccountLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <AccountDashboardPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:orderId', element: <OrderDetailPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },

      /*
       * Admin panel. RequireAdmin wraps the layout, not the pages, for the same
       * reason RequireAuth does above — and it sits *outside* AdminLayout so a
       * customer who reaches /admin is not shown the admin shell around a
       * refusal.
       *
       * It also means the lazy dashboard chunk is never even requested by a
       * non-admin, since the <Outlet /> it would mount into is not rendered.
       * That is tidiness, not secrecy: the chunk contains no data, and access
       * to everything it would display is enforced by Appwrite itself.
       */
      {
        path: 'admin',
        element: (
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        ),
        children: [{ index: true, element: <AdminDashboardPage /> }],
      },

      ...devRoutes,

      { path: '*', element: <NotFound /> },
    ],
  },
])
