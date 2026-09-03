import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'Set pickup days, hours and the lead time a cake order needs',
  'Edit the shop address, contact email and phone number',
  'Close the shop for a holiday with a message customers see',
  'Manage the social links in the footer',
  'Review who holds admin access',
] as const

export function AdminSettingsPage() {
  return (
    <AdminPlaceholderPage
      title="Settings"
      description="Pickup hours, shop details and the values the storefront reads from configuration."
      planned={PLANNED}
    />
  )
}
