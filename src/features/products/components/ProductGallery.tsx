import { useState } from 'react'

import { ProductImage } from '@/components/media'
import type { ProductImage as ProductImageEntity } from '../types'

import './product-gallery.css'

interface ProductGalleryProps {
  images: readonly ProductImageEntity[]
  /** Used when the product has no photography yet. Describes what will be there. */
  fallbackAlt: string
  className?: string
}

/**
 * The product's photographs.
 *
 * ## No photography is the normal case
 *
 * Every product today has an empty `images` list, so the gallery falls back to
 * a single placeholder that still carries the product's descriptive alt text.
 * Uploading photographs and storing their file ids turns the same component
 * into a real gallery with no code change.
 *
 * ## Thumbnails
 *
 * Shown only when there is more than one image — a lone thumbnail under a photo
 * is noise. They are buttons rather than links: they change what this page
 * shows, they do not navigate. Each one names the image it selects, so a screen
 * reader user hears "Show: a slice showing the layers" rather than "button, 2".
 */
export function ProductGallery({ images, fallbackAlt, className }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)

  // Guards against an index left over from a previous product with more images.
  const safeIndex = activeIndex < images.length ? activeIndex : 0
  const active = images[safeIndex]

  return (
    <div className={['gallery', className].filter(Boolean).join(' ')}>
      <figure className="gallery__main">
        <ProductImage
          {...(active ? { fileId: active.fileId } : {})}
          alt={active?.alt ?? fallbackAlt}
          ratio="square"
          rounded="lg"
          maxWidth={960}
          sizes="(min-width: 900px) 42vw, 92vw"
          priority
        />
      </figure>

      {images.length > 1 ? (
        <ul className="gallery__thumbs" role="list">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className="gallery__thumb"
                aria-current={index === safeIndex ? 'true' : undefined}
                aria-label={`Show: ${image.alt}`}
                onClick={() => {
                  setActiveIndex(index)
                }}
              >
                <ProductImage
                  fileId={image.fileId}
                  /*
                   * Empty alt: the button already carries the description, and
                   * repeating it here would have a screen reader read every
                   * caption twice.
                   */
                  alt=""
                  ratio="square"
                  rounded="md"
                  maxWidth={160}
                  sizes="80px"
                  placeholderLabel={false}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
