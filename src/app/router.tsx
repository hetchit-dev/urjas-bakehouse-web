import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { NotFound } from '@/components/feedback/NotFound'
import { RouteErrorBoundary } from '@/components/feedback/RouteErrorBoundary'
import { AccountDashboardPage } from '@/features/account/pages/AccountDashboardPage'
import { OrderDetailPage } from '@/features/account/pages/OrderDetailPage'
import { OrdersPage } from '@/features/account/pages/OrdersPage'
import { ProfilePage } from '@/features/account/pages/ProfilePage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { SignupPage } from '@/features/auth/pages/SignupPage'
import { CartPage } from '@/features/cart/pages/CartPage'
import { CheckoutPage } from '@/features/checkout/pages/CheckoutPage'
import { AboutPage } from '@/features/content/pages/AboutPage'
import { ContactPage } from '@/features/content/pages/ContactPage'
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

      // Purchase
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },

      // Auth
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },

      // Signed-in customer area
      {
        path: 'account',
        element: <AccountLayout />,
        children: [
          { index: true, element: <AccountDashboardPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:orderId', element: <OrderDetailPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },

      // Admin
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [{ index: true, element: <AdminDashboardPage /> }],
      },

      { path: '*', element: <NotFound /> },
    ],
  },
])
