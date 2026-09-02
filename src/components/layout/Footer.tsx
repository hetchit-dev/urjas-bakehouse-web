import { Link } from 'react-router-dom'

import { HELP_NAV, INFORMATION_NAV, SHOP_NAV } from '@/app/navigation'
import type { NavItem } from '@/app/navigation'
import { ClockIcon, FacebookIcon, InstagramIcon, MailIcon, MapPinIcon } from '@/components/icons'
import { siteConfig } from '@/lib/siteConfig'

import { Container } from './Container'
import { Logo } from './Logo'

import './footer.css'

interface FooterColumnProps {
  heading: string
  items: readonly NavItem[]
}

function FooterColumn({ heading, items }: FooterColumnProps) {
  return (
    <nav className="site-footer__column" aria-label={heading}>
      <h2 className="site-footer__heading">{heading}</h2>
      <ul className="site-footer__list" role="list">
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="site-footer__link">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

interface SocialLinkProps {
  href: string | null
  label: string
  children: React.ReactNode
}

/**
 * Renders a real link once a URL is configured, and an inert, visibly muted
 * placeholder until then.
 *
 * A link to `#` would be worse than nothing: it looks live, takes focus, and
 * goes nowhere. This makes the missing account obvious instead.
 */
function SocialLink({ href, label, children }: SocialLinkProps) {
  if (href === null) {
    return (
      <span
        className="site-footer__social site-footer__social--pending"
        title={`${label} — link coming soon`}
      >
        {children}
        <span className="site-footer__sr-only">{label} — link coming soon</span>
      </span>
    )
  }

  return (
    <a
      href={href}
      className="site-footer__social"
      target="_blank"
      rel="noreferrer noopener"
      aria-label={`${label} (opens in a new tab)`}
    >
      {children}
    </a>
  )
}

/**
 * The public site footer.
 *
 * Business details come from `siteConfig` and are bracketed placeholders until
 * the CMS `site_settings` document exists — nothing here is invented.
 */
export function Footer() {
  const { pickupLocation, businessHours, contactEmail, social, tagline, name } = siteConfig
  const emailIsPlaceholder = contactEmail.startsWith('[')

  return (
    <footer className="site-footer">
      <Container>
        <div className="site-footer__grid">
          {/* Brand */}
          <div className="site-footer__brand">
            <Logo />
            <p className="site-footer__tagline">{tagline}</p>

            <ul className="site-footer__details" role="list">
              <li className="site-footer__detail">
                <MapPinIcon className="site-footer__detail-icon" />
                <span>
                  <span className="site-footer__detail-label">Pickup</span>
                  {pickupLocation}
                </span>
              </li>
              <li className="site-footer__detail">
                <ClockIcon className="site-footer__detail-icon" />
                <span>
                  <span className="site-footer__detail-label">Hours</span>
                  {businessHours}
                </span>
              </li>
              <li className="site-footer__detail">
                <MailIcon className="site-footer__detail-icon" />
                <span>
                  <span className="site-footer__detail-label">Email</span>
                  {emailIsPlaceholder ? (
                    contactEmail
                  ) : (
                    <a href={`mailto:${contactEmail}`} className="site-footer__link">
                      {contactEmail}
                    </a>
                  )}
                </span>
              </li>
            </ul>
          </div>

          <FooterColumn heading="Shop" items={SHOP_NAV} />
          <FooterColumn heading="Information" items={INFORMATION_NAV} />
          <FooterColumn heading="Help" items={HELP_NAV} />

          {/* Social */}
          <div className="site-footer__column">
            <h2 className="site-footer__heading">Follow</h2>
            <div className="site-footer__socials">
              <SocialLink href={social.instagram} label="Instagram">
                <InstagramIcon />
              </SocialLink>
              <SocialLink href={social.facebook} label="Facebook">
                <FacebookIcon />
              </SocialLink>
            </div>
          </div>
        </div>

        <div className="site-footer__bar">
          <p className="site-footer__legal">
            &copy; {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <p className="site-footer__note">Pickup only &middot; Toronto, ON</p>
        </div>
      </Container>
    </footer>
  )
}
