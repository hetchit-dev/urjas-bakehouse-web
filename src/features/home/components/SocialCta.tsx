import { FacebookIcon, InstagramIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { PlaceholderImage } from '@/components/media'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { siteConfig } from '@/lib/siteConfig'

import { socialCta } from '../content/homeContent'

import './social-cta.css'

/**
 * The follow-us band.
 *
 * The buttons become real links the moment a URL is set in `siteConfig` (or, in
 * time, arrives from the CMS). Until then they render as muted, inert
 * placeholders — a live-looking button pointing at `#` is worse than an
 * obviously unfinished one.
 *
 * The image strip stands in for a future feed of photographs.
 */
export function SocialCta() {
  const { instagram, facebook } = siteConfig.social

  return (
    <section className="social" aria-labelledby="social-heading">
      <Container>
        <div className="social__inner">
          <div className="social__content">
            <p className="social__eyebrow">{socialCta.eyebrow}</p>
            <h2 id="social-heading" className="social__title">
              {socialCta.title}
            </h2>
            <p className="social__lead">{socialCta.lead}</p>

            <div className="social__actions">
              {instagram ? (
                <a
                  href={instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonClassName({ variant: 'primary' })}
                >
                  <InstagramIcon />
                  Instagram
                </a>
              ) : (
                <span className="social__pending">
                  <InstagramIcon />
                  Instagram &mdash; coming soon
                </span>
              )}

              {facebook ? (
                <a
                  href={facebook}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonClassName({ variant: 'outline' })}
                >
                  <FacebookIcon />
                  Facebook
                </a>
              ) : (
                <span className="social__pending">
                  <FacebookIcon />
                  Facebook &mdash; coming soon
                </span>
              )}
            </div>
          </div>

          <ul className="social__feed" role="list">
            {[
              'A tray of cupcakes fresh from the oven',
              'A cheesecake being finished by hand',
              'Boxed gift hampers ready for collection',
              'A celebration cake decorated with piped icing',
            ].map((description) => (
              <li key={description}>
                <PlaceholderImage
                  ratio="square"
                  alt={description}
                  label={false}
                  rounded="md"
                />
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}
