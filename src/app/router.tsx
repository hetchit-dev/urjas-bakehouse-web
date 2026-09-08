import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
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

import { adminRoutes } from '@/features/admin/adminRoutes'

import { AccountLayout } from './layouts/AccountLayout'
import { RootLayout } from './layouts/RootLayout'

/**
 * The admin shell itself is lazily loaded, not just its pages, so a customer
 * downloads none of it. The Suspense boundary that covers it is in the route
 * below, because AdminLayout cannot provide a fallback for its own loading.
 */
const AdminLayout = lazy(() =>
  import('./layouts/AdminLayout').then((module) => ({ default: module.AdminLayout })),
)

/**
 * The design system gallery is a review surface, not a product page.
 *
 * The dynamic import sits *inside* the DEV branch on purpose. A top-level
 * `lazy(() => import(...))` would emit the chunk into the production build even
 * though the route was never registered; keeping it here lets the bundler drop
 * the branch, and the chunk with it, when DEV is statically false.
 */
/**
 * Checkout, split out of the main bundle.
 *
 * These four screens are the only part of the storefront that needs React Hook
 * Form, and carrying it on every page load costs about 28 kB for a library most
 * visitors never reach. Splitting here puts that cost on the one journey that
 * uses it.
 *
 * The three screens after the form are reached by query string
 * (`?order=…&t=…`) rather than a path parameter: Stripe's `success_url` and
 * `cancel_url` are plain strings built server-side, and one shape that also
 * works for an email link and a bookmark is worth more than a prettier URL.
 */
const checkoutRoutes: RouteObject[] = [
  {
    path: 'checkout',
    lazy: async () => {
      const { CheckoutPage } = await import('@/features/checkout/pages/CheckoutPage')
      return { Component: CheckoutPage }
    },
  },
  {
    path: 'checkout/processing',
    lazy: async () => {
      const { PaymentProcessingPage } = await import(
        '@/features/checkout/pages/PaymentProcessingPage'
      )
      return { Component: PaymentProcessingPage }
    },
  },
  {
    path: 'checkout/payment-failed',
    lazy: async () => {
      const { PaymentFailedPage } = await import('@/features/checkout/pages/PaymentFailedPage')
      return { Component: PaymentFailedPage }
    },
  },
  {
    path: 'checkout/confirmation',
    lazy: async () => {
      const { OrderConfirmationPage } = await import(
        '@/features/checkout/pages/OrderConfirmationPage'
      )
      return { Component: OrderConfirmationPage }
    },
  },
]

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
      ...checkoutRoutes,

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

      ...devRoutes,

      { path: '*', element: <NotFound /> },
    ],
  },

  /*
   * The admin panel is a SIBLING of the storefront, not a child of it.
   *
   * Nested under RootLayout it would inherit the storefront header, the cart
   * drawer and the marketing footer — chrome that is wrong for a tool, and a
   * cart badge that means nothing to somebody working through the pickup queue.
   * AdminLayout provides its own header, skip link, focus handling and scroll
   * restoration instead.
   *
   * RequireAdmin wraps the layout rather than each page, so a screen added to
   * `adminRoutes` is guarded by construction — a guard you have to remember to
   * add is a guard that eventually gets forgotten. It sits *outside* the layout
   * so a customer who reaches /admin is not shown the admin shell wrapped
   * around a refusal, and outside Suspense so the shell chunk is not even
   * requested for them.
   */
  {
    path: '/admin',
    element: (
      <RequireAdmin>
        <LoadingBoundary label="Opening the admin panel">
          <AdminLayout />
        </LoadingBoundary>
      </RequireAdmin>
    ),
    errorElement: <RouteErrorBoundary />,
    children: adminRoutes,
  },
])
