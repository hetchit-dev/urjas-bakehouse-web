import { RoutePlaceholder } from '@/components/feedback/RoutePlaceholder'
import { useParams } from 'react-router-dom'

export function ProductDetailPage() {
  const { slug } = useParams()

  return (
    <RoutePlaceholder
      title="Product detail"
      note="Branches on product type: a standard item, or a customizable cake with flavour, weight and message. Screens 03 and 04."
    >
      <p className="route-placeholder__path">slug: {slug}</p>
    </RoutePlaceholder>
  )
}
