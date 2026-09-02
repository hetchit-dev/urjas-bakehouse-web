import type { CSSProperties } from 'react'

import './skeleton.css'

export type SkeletonShape = 'text' | 'rect' | 'circle'

interface SkeletonProps {
  shape?: SkeletonShape
  /** Any CSS length, e.g. `"12rem"` or `"100%"`. */
  width?: string
  /** Any CSS length. Ignored for `text`, which sizes from the line height. */
  height?: string
  /** Number of stacked lines. `text` only — the last line is shortened. */
  lines?: number
  radius?: 'none' | 'sm' | 'md' | 'card' | 'pill' | 'circle'
  className?: string
}

/**
 * A loading placeholder shaped like the content it stands in for.
 *
 * Skeletons are purely decorative and are hidden from assistive technology —
 * announcing "loading" once from the surrounding region is far better than a
 * screen reader reading out a dozen empty boxes. Wrap a group in
 * `SkeletonGroup` to provide that announcement.
 */
export function Skeleton({
  shape = 'text',
  width,
  height,
  lines = 1,
  radius,
  className,
}: SkeletonProps) {
  const resolvedRadius = radius ?? (shape === 'circle' ? 'circle' : shape === 'text' ? 'sm' : 'md')

  const style: CSSProperties = {
    ...(width ? { width } : {}),
    ...(height && shape !== 'text' ? { height } : {}),
  }

  const classes = [
    'skeleton',
    `skeleton--${shape}`,
    `skeleton--radius-${resolvedRadius}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (shape === 'text' && lines > 1) {
    return (
      <span className="skeleton-lines" aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className={`${classes}${index === lines - 1 ? ' skeleton--last-line' : ''}`}
            style={style}
          />
        ))}
      </span>
    )
  }

  return <span className={classes} style={style} aria-hidden="true" />
}

interface SkeletonGroupProps {
  children: React.ReactNode
  /** Announced while the content loads. */
  label?: string
  className?: string
}

/**
 * Wraps a set of skeletons in one polite live region, so the load is announced
 * once rather than per placeholder.
 */
export function SkeletonGroup({ children, label = 'Loading', className }: SkeletonGroupProps) {
  return (
    <div className={className} role="status" aria-busy="true" aria-live="polite">
      <span className="skeleton-group__label">{label}…</span>
      {children}
    </div>
  )
}
