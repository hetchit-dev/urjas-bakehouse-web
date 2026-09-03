import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'See stock levels across every product and cake weight in one list',
  'Adjust stock by hand after a bake',
  'Set a low-stock threshold per product',
  'Mark something sold out for the day without editing the product',
  'Review what sold out most often',
] as const

export function AdminInventoryPage() {
  return (
    <AdminPlaceholderPage
      title="Inventory"
      description="What is in stock, what is running out, and what has sold through."
      planned={PLANNED}
    />
  )
}
