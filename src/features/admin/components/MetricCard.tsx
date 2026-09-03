import { Card } from '@/components/ui'
import { StatusBadge } from '@/components/ui'
import type { StatusIntent } from '@/components/ui'

import './metric-card.css'

interface MetricCardProps {
  label: string
  /**
   * The number, when there genuinely is one. Omit it and the card shows an em
   * dash and the `note` instead — which is the honest state for every metric on
   * this dashboard today, because nothing writes orders yet.
   *
   * There is deliberately no default, sample or illustrative value. A dashboard
   * that invents numbers is worse than one that admits it has none: the first
   * gets acted on.
   */
  value?: string
  /** Why there is no value, or what the value means. */
  note: string
  badge?: { label: string; intent: StatusIntent }
}

/** One figure on the dashboard, or an honest explanation of its absence. */
export function MetricCard({ label, value, note, badge }: MetricCardProps) {
  const hasValue = value !== undefined

  return (
    <Card padding="md" elevation="none" className="metric-card">
      <div className="metric-card__top">
        <p className="metric-card__label">{label}</p>
        {badge ? (
          <StatusBadge intent={badge.intent} size="sm">
            {badge.label}
          </StatusBadge>
        ) : null}
      </div>

      <p className={hasValue ? 'metric-card__value' : 'metric-card__value metric-card__value--none'}>
        {/* An em dash, not a zero. Zero is a measurement; this is the absence of
            one, and showing "0 orders today" before orders can exist would be a
            statement about the bakehouse rather than about the software. */}
        {hasValue ? value : '—'}
      </p>

      <p className="metric-card__note">{note}</p>
    </Card>
  )
}
