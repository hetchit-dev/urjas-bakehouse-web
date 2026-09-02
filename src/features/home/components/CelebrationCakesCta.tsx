import { Link } from 'react-router-dom'

import { ArrowRightIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { ContentImage } from '@/components/media'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { celebrationCakes } from '../content/homeContent'

import './celebration-cakes.css'

/**
 * The custom-cake call to action.
 *
 * The one dark band on the page. Celebration cakes are the highest-value,
 * highest-consideration product, so this section is given a different ground
 * entirely — it should stop the scroll rather than blend into the run of cream
 * and pink sections around it.
 */
export function CelebrationCakesCta() {
  return (
    <section className="cakes-cta" aria-labelledby="cakes-cta-heading">
      <Container>
        <div className="cakes-cta__inner">
          <div className="cakes-cta__content">
            <p className="cakes-cta__eyebrow">{celebrationCakes.eyebrow}</p>
            <h2 id="cakes-cta-heading" className="cakes-cta__title">
              {celebrationCakes.title}
            </h2>
            <p className="cakes-cta__lead">{celebrationCakes.lead}</p>
            <p className="cakes-cta__note">{celebrationCakes.note}</p>

            <Link
              to={celebrationCakes.cta.to}
              className={buttonClassName({ variant: 'primary', size: 'lg' })}
            >
              {celebrationCakes.cta.label}
              <ArrowRightIcon />
            </Link>
          </div>

          <div className="cakes-cta__media">
            <ContentImage
              alt="A tiered celebration cake decorated by hand"
              ratio="square"
              rounded="lg"
              sizes="(min-width: 900px) 40vw, 100vw"
            />
          </div>
        </div>
      </Container>
    </section>
  )
}
