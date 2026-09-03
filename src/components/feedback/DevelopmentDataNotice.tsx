import { developmentCatalogReason, isDevelopmentCatalog } from '@/lib/catalogSource'

import './development-notice.css'

interface DevelopmentDataNoticeProps {
  /** What is being shown from fixtures, e.g. "products" or "this product". */
  subject?: string
  className?: string
}

/**
 * Says, unmissably, that what is on screen is invented data.
 *
 * The rule this enforces is that nothing may ever look like real shop
 * information when it is not: prices here are illustrative, stock levels are
 * made up, and the allergen text is an explicit placeholder rather than a
 * guess. A quiet console warning would not do — the person reviewing the page
 * is looking at the page.
 *
 * Renders nothing at all when the catalogue is coming from Appwrite, so it can
 * be dropped into any catalogue surface unconditionally.
 */
export function DevelopmentDataNotice({
  subject = 'products',
  className,
}: DevelopmentDataNoticeProps) {
  if (!isDevelopmentCatalog) return null

  return (
    <aside
      className={['dev-notice', className].filter(Boolean).join(' ')}
      aria-label="Development data notice"
    >
      <span className="dev-notice__tag">Development data</span>
      <p className="dev-notice__body">
        The {subject} below are placeholders, not the real catalogue. Prices are illustrative,
        stock levels are invented, and ingredient and allergen text is a placeholder — do not
        rely on any of it. {developmentCatalogReason}
      </p>
    </aside>
  )
}
