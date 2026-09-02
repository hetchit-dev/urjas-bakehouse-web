import { ClockIcon, MailIcon, MapPinIcon, NoShippingIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { siteConfig } from '@/lib/siteConfig'

import './pickup-only.css'

/**
 * The pickup-only notice.
 *
 * Two jobs, in order of importance: state plainly that there is no shipping, so
 * nobody reaches checkout expecting delivery; and show where and when to
 * collect.
 *
 * Location, hours and email are read from `siteConfig` and render as visible
 * bracketed placeholders until the real details are supplied — no address or
 * opening time is invented here.
 */
export function PickupOnly() {
  const { pickupLocation, businessHours, contactEmail } = siteConfig
  const emailIsPlaceholder = contactEmail.startsWith('[')

  const details = [
    { id: 'where', icon: <MapPinIcon />, label: 'Where to collect', value: pickupLocation },
    { id: 'when', icon: <ClockIcon />, label: 'Collection hours', value: businessHours },
    { id: 'contact', icon: <MailIcon />, label: 'Questions', value: contactEmail },
  ]

  return (
    <section className="pickup" aria-labelledby="pickup-heading">
      <Container>
        <div className="pickup__panel">
          <div className="pickup__lead">
            <span className="pickup__icon" aria-hidden="true">
              <NoShippingIcon />
            </span>

            <div>
              <h2 id="pickup-heading" className="pickup__title">
                Pickup only
              </h2>
              <p className="pickup__statement">
                Shipping is currently unavailable. Every order is collected in person from the
                bakehouse, so it reaches you as fresh as it left the oven.
              </p>
            </div>
          </div>

          <ul className="pickup__details" role="list">
            {details.map((detail) => (
              <li key={detail.id} className="pickup__detail">
                <span className="pickup__detail-icon" aria-hidden="true">
                  {detail.icon}
                </span>
                <span className="pickup__detail-text">
                  <span className="pickup__detail-label">{detail.label}</span>
                  <span className="pickup__detail-value">
                    {detail.id === 'contact' && !emailIsPlaceholder ? (
                      <a href={`mailto:${contactEmail}`} className="pickup__detail-link">
                        {contactEmail}
                      </a>
                    ) : (
                      detail.value
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}
