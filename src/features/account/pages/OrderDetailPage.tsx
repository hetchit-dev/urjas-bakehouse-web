import { RoutePlaceholder } from '@/components/feedback/RoutePlaceholder'
import { useParams } from 'react-router-dom'

export function OrderDetailPage() {
  const { orderId } = useParams()

  return (
    <RoutePlaceholder
      title="Order detail"
      note="Items, pickup details and status timeline for one order. Screen 11."
    >
      <p className="route-placeholder__path">orderId: {orderId}</p>
    </RoutePlaceholder>
  )
}
