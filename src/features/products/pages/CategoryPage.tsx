import { RoutePlaceholder } from '@/components/feedback/RoutePlaceholder'
import { useParams } from 'react-router-dom'

export function CategoryPage() {
  const { category } = useParams()

  return (
    <RoutePlaceholder
      title="Category"
      note="The same listing as Shop, scoped to one category. Screen 02."
    >
      <p className="route-placeholder__path">category: {category}</p>
    </RoutePlaceholder>
  )
}
