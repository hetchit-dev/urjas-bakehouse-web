import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'Create, edit, duplicate and retire a product',
  'Set price, description, ingredients, allergens and serving information',
  'Manage the weights a cake is available in, each with its own price',
  'Manage which flavours a cake can be made in',
  'Upload and reorder product photography',
  'Mark a product unavailable without deleting it',
] as const

export function AdminProductsPage() {
  return (
    <AdminPlaceholderPage
      title="Products"
      description="Everything the shop sells, including which cakes come in which weights and flavours."
      planned={PLANNED}
    />
  )
}
