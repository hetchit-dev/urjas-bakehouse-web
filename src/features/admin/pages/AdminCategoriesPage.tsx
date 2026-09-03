import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'Create, rename and reorder categories',
  'Set the slug that appears in the shop URL',
  'Write the short description shown on the category card',
  'See how many products sit in each category before changing one',
] as const

export function AdminCategoriesPage() {
  return (
    <AdminPlaceholderPage
      title="Categories"
      description="How the shop is grouped for customers browsing the storefront."
      planned={PLANNED}
    />
  )
}
