import { AdminPlaceholderPage } from '../components/AdminPlaceholderPage'

const PLANNED = [
  'Filter by status, pickup date and payment state',
  'Move an order through confirmed, preparing, ready and collected',
  'Open one order to see its items, cake configurations and pickup window',
  'Print or read out a pickup slip',
  'Refund or cancel, with a reason recorded against the order',
] as const

export function AdminOrdersPage() {
  return (
    <AdminPlaceholderPage
      title="Orders"
      description="The pickup queue: every order, what stage it is at, and what still has to be baked."
      planned={PLANNED}
    />
  )
}
