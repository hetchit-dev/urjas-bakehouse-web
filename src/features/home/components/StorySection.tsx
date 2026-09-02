import { Link } from 'react-router-dom'

import { ContentImage } from '@/components/media'
import { Container } from '@/components/layout/Container'
import { buttonClassName } from '@/components/ui/buttonStyles'
import type { StoryBlock } from '../content/homeContent'

import './story-section.css'

interface StorySectionProps {
  block: StoryBlock
  /** Alt text for the photograph that will fill this slot. */
  imageAlt: string
  imageFileId?: string | undefined
  /** Which side the image sits on at desktop widths. */
  imageSide?: 'start' | 'end'
  tone?: 'cream' | 'wall' | 'surface'
  /** Portrait suits a person; landscape suits a building. */
  imageRatio?: 'portrait' | 'landscape' | 'square'
  id?: string
}

/**
 * A two-column editorial block: photograph on one side, story on the other.
 *
 * Deliberately unlike the product grids — wide measure, generous leading, an
 * offset image with a soft shape behind it, and no cards. It reads as a page
 * about people, not a page of things for sale.
 *
 * Unwritten copy renders in a visibly marked "needs copy" style rather than
 * being quietly filled with invented biography.
 */
export function StorySection({
  block,
  imageAlt,
  imageFileId,
  imageSide = 'start',
  tone = 'cream',
  imageRatio = 'portrait',
  id,
}: StorySectionProps) {
  const headingId = `${block.title.replace(/\W+/g, '-').toLowerCase()}-heading`

  return (
    <section
      className={`story story--${tone} story--image-${imageSide}`}
      aria-labelledby={headingId}
      {...(id !== undefined ? { id } : {})}
    >
      <Container>
        <div className="story__inner">
          <div className="story__media">
            <div className="story__media-shape" aria-hidden="true" />
            <ContentImage
              {...(imageFileId !== undefined ? { fileId: imageFileId } : {})}
              alt={imageAlt}
              ratio={imageRatio}
              rounded="lg"
              className="story__image"
              sizes="(min-width: 900px) 45vw, 100vw"
            />
          </div>

          <div className="story__content">
            <p className="story__eyebrow">{block.eyebrow}</p>
            <h2 id={headingId} className="story__title">
              {block.title}
            </h2>
            <p className="story__lead">{block.lead}</p>

            <div className="story__draft">
              {block.draftParagraphs.map((paragraph) => (
                <p key={paragraph} className="story__draft-paragraph">
                  {paragraph}
                </p>
              ))}
            </div>

            {block.cta ? (
              <Link
                to={block.cta.to}
                className={buttonClassName({ variant: 'outline', size: 'md' })}
              >
                {block.cta.label}
              </Link>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  )
}
