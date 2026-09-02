import { BagIcon, HandHeartIcon, LeafIcon, SparkleIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { qualities } from '../content/homeContent'

import './qualities-strip.css'

const ICONS: Record<string, React.ReactNode> = {
  'small-batch': <SparkleIcon />,
  'quality-ingredients': <LeafIcon />,
  handmade: <HandHeartIcon />,
  'pickup-only': <BagIcon />,
}

/**
 * A slim band of the bakery's four qualities.
 *
 * Intentionally low-contrast and compact: it is a reassurance strip between two
 * larger sections, not a feature in its own right. Giving it the visual weight
 * of a real section would break the page's rhythm.
 */
export function QualitiesStrip() {
  return (
    <section className="qualities" aria-label="What makes our bakes different">
      <Container>
        <ul className="qualities__list" role="list">
          {qualities.map((quality) => (
            <li key={quality.id} className="qualities__item">
              <span className="qualities__icon" aria-hidden="true">
                {ICONS[quality.id]}
              </span>
              <span className="qualities__text">
                <span className="qualities__label">{quality.label}</span>
                <span className="qualities__description">{quality.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
