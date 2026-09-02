import { Link } from 'react-router-dom'

import { Container } from './Container'

import './footer.css'

const FOOTER_COLUMNS = [
  {
    heading: 'Shop',
    links: [
      { to: '/shop', label: 'All treats' },
      { to: '/cakes', label: 'Celebration cakes' },
    ],
  },
  {
    heading: 'About',
    links: [
      { to: '/about', label: 'Our story' },
      { to: '/contact', label: 'Contact us' },
    ],
  },
  {
    heading: 'Help',
    links: [
      { to: '/account/orders', label: 'My orders' },
      { to: '/cart', label: 'Cart' },
    ],
  },
] as const

/**
 * Site footer. The column contents become CMS-driven at the content phase.
 */
export function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="site-footer__columns">
          <div className="site-footer__brand-block">
            <p className="site-footer__brand">Urja&rsquo;s Bakehouse</p>
            <p className="site-footer__tagline">
              Small-batch bakes, handmade with care. Pickup only.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.heading} className="site-footer__column" aria-label={column.heading}>
              <h2 className="site-footer__heading">{column.heading}</h2>
              <ul className="site-footer__list" role="list">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="site-footer__link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="site-footer__legal">
          &copy; {new Date().getFullYear()} Urja&rsquo;s Bakehouse. All rights reserved.
        </p>
      </Container>
    </footer>
  )
}
