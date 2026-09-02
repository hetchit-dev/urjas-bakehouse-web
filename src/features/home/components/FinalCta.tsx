import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { finalCta } from '../content/homeContent'

import { Sprinkles } from './HeroDecor'

import './final-cta.css'

/**
 * The closing call to action, immediately above the footer.
 *
 * Reuses the hero's sprinkles so the page opens and closes on the same motif —
 * a small bookend that makes the homepage feel composed rather than assembled.
 */
export function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-cta-heading">
      <Sprinkles className="final-cta__sprinkles" />

      <Container width="narrow">
        <div className="final-cta__inner">
          <h2 id="final-cta-heading" className="final-cta__title">
            {finalCta.title}
          </h2>
          <p className="final-cta__lead">{finalCta.lead}</p>

          <div className="final-cta__actions">
            <Link
              to={finalCta.primary.to}
              className={buttonClassName({ variant: 'primary', size: 'lg' })}
            >
              {finalCta.primary.label}
            </Link>
            <Link
              to={finalCta.secondary.to}
              className={buttonClassName({ variant: 'ghost', size: 'lg' })}
            >
              {finalCta.secondary.label}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
