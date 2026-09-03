import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'Edit the About, Pickup, FAQ, Privacy and Terms pages',
  'Change the homepage hero and its imagery',
  'Add, approve and reorder customer testimonials',
  'Publish or unpublish a block without deleting it',
] as const

export function AdminContentPage() {
  return (
    <AdminPlaceholderPage
      title="Content"
      description="The words and pictures on the storefront — pages, banners and testimonials."
      planned={PLANNED}
    />
  )
}
