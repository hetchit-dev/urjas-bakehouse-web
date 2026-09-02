import { Link } from 'react-router-dom'

import { ContentImage } from '@/components/media'
import { siteConfig } from '@/lib/siteConfig'

import './logo.css'

interface LogoProps {
  /**
   * Appwrite file id for the final logo, once it exists in the brand assets
   * bucket. Until then the placeholder mark renders in its place at exactly the
   * same size, so dropping the real artwork in shifts nothing.
   */
  fileId?: string | undefined
  size?: 'sm' | 'md'
  /** Hides the wordmark, leaving the mark alone. */
  markOnly?: boolean
  className?: string
}

/**
 * The brand lockup: mark plus wordmark, linking home.
 *
 * The link carries the accessible name, so the mark itself is decorative — a
 * screen reader hears "Urja's Bakehouse, home" once rather than the image
 * description and the wordmark back to back.
 */
export function Logo({ fileId, size = 'md', markOnly = false, className }: LogoProps) {
  const classes = ['logo', `logo--${size}`, className].filter(Boolean).join(' ')

  return (
    <Link to="/" className={classes} aria-label={`${siteConfig.name} — home`}>
      <span className="logo__mark">
        <ContentImage
          bucket="brand"
          {...(fileId !== undefined ? { fileId } : {})}
          ratio="square"
          alt=""
          rounded="circle"
          placeholderLabel={false}
          priority
        />
      </span>

      {markOnly ? null : (
        <span className="logo__word" aria-hidden="true">
          <span className="logo__word-top">Urja&rsquo;s</span>
          <span className="logo__word-bottom">Bakehouse</span>
        </span>
      )}
    </Link>
  )
}
