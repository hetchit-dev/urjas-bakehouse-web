import { Badge } from '@/components/ui'
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from '../types'
import type { OrderStatus } from '../types'

interface OrderStatusBadgeProps {
  status: OrderStatus
  size?: 'sm' | 'md'
}

/**
 * An order's status, in customer wording.
 *
 * The one place `OrderStatus` becomes text, so a list, a detail page and a
 * future confirmation email cannot describe the same state three ways. Colour
 * is never the only signal — every state has distinct wording.
 */
export function OrderStatusBadge({ status, size = 'md' }: OrderStatusBadgeProps) {
  return (
    <Badge tone={ORDER_STATUS_TONES[status]} size={size} variant="soft">
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  )
}
