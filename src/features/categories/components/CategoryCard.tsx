import { Link } from 'react-router-dom'

import { ContentImage } from '@/components/media'
import type { Category } from '../types'

import './category-card.css'

interface CategoryCardProps {
  category: Category
  /** Eagerly load the image. Use above the fold only. */
  priority?: boolean
  className?: string
}

/**
 * A category tile linking into the shop.
 *
 * The whole tile is a single link — there is only one destination, so there is
 * only one control. The image is decorative within it (`alt=""`) because the
 * link already announces the category by name; describing the picture as well
 * would make a screen reader read "Cheesecakes" twice per tile.
 */
export function CategoryCard({ category, priority = false, className }: CategoryCardProps) {
  const { name, slug, description, imageFileId } = category

  return (
    <Link
      to={`/shop/${slug}`}
      className={['category-card', className].filter(Boolean).join(' ')}
    >
      <span className="category-card__media">
        <ContentImage
          {...(imageFileId !== undefined ? { fileId: imageFileId } : {})}
          alt=""
          ratio="square"
          rounded="none"
          placeholderLabel={false}
          priority={priority}
        />
      </span>

      <span className="category-card__body">
        <span className="category-card__name">{name}</span>
        {description ? (
          <span className="category-card__description">{description}</span>
        ) : null}
      </span>
    </Link>
  )
}
