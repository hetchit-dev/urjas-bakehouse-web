import { Link } from 'react-router-dom'

import { ContentImage } from '@/components/media'
import { Container } from '@/components/layout/Container'
import { buttonClassName } from '@/components/ui/buttonStyles'

import { HeadlineUnderline, ScallopedEdge, Sprinkles } from './HeroDecor'

import './hero.css'

interface HeroProps {
  /** Appwrite file id for the hero photograph, once it exists. */
  imageFileId?: string | undefined
}

/**
 * The homepage hero.
 *
 * Split on desktop, stacked on mobile. The image is the only above-the-fold
 * asset marked `priority`, so it is the one thing the browser is told to fetch
 * eagerly at high priority.
 *
 * The headline is a single `<h1>`; "magic" is emphasised with a span and a
 * hand-drawn underline, which is decoration only — the sentence reads normally
 * to a screen reader.
 */
export function Hero({ imageFileId }: HeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <Sprinkles className="hero__sprinkles hero__sprinkles--left" />
      <Sprinkles className="hero__sprinkles hero__sprinkles--right" />

      <Container>
        <div className="hero__inner">
          <div className="hero__content">
            <p className="hero__eyebrow">Small batch &middot; Toronto &middot; Pickup only</p>

            <h1 id="hero-heading" className="hero__headline">
              Made with a little{' '}
              <span className="hero__emphasis">
                magic
                <HeadlineUnderline className="hero__underline" />
              </span>{' '}
              &amp; a lot of love.
            </h1>

            <p className="hero__supporting">
              Cheesecakes, brownies and celebration cakes baked to order in small batches — no
              preservatives, nothing rushed, everything finished by hand.
            </p>

            <div className="hero__actions">
              <Link to="/shop" className={buttonClassName({ variant: 'primary', size: 'lg' })}>
                Shop Desserts
              </Link>
              <Link to="/about" className={buttonClassName({ variant: 'outline', size: 'lg' })}>
                Meet Urja
              </Link>
            </div>
          </div>

          <div className="hero__media">
            <div className="hero__media-blob" aria-hidden="true" />
            <ContentImage
              {...(imageFileId !== undefined ? { fileId: imageFileId } : {})}
              alt="Urja welcoming customers with freshly baked desserts"
              ratio="landscape"
              rounded="lg"
              priority
              className="hero__image"
              sizes="(min-width: 900px) 50vw, 100vw"
            />
          </div>
        </div>
      </Container>

      <ScallopedEdge className="hero__scallop" />
    </section>
  )
}
