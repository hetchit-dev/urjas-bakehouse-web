import type { ReactNode } from 'react'

import './divider.css'

interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  /** Optional centred label, e.g. "or". Rendered inside the rule. */
  children?: ReactNode
  /** Vertical space around a horizontal divider. */
  spacing?: 'none' | 'sm' | 'md' | 'lg'
  tone?: 'default' | 'strong' | 'accent'
  className?: string
}

/**
 * A visual rule between blocks of content.
 *
 * A plain divider is decorative, so it is hidden from assistive technology —
 * screen reader users already get the structure from headings and landmarks. A
 * labelled divider carries text, so it stays exposed with `role="separator"`.
 */
export function Divider({
  orientation = 'horizontal',
  children,
  spacing = 'md',
  tone = 'default',
  className,
}: DividerProps) {
  const classes = [
    'divider',
    `divider--${orientation}`,
    `divider--space-${spacing}`,
    `divider--${tone}`,
    children ? 'divider--labelled' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (children) {
    return (
      <div className={classes} role="separator" aria-orientation={orientation}>
        <span className="divider__label">{children}</span>
      </div>
    )
  }

  return <div className={classes} role="presentation" aria-hidden="true" />
}
