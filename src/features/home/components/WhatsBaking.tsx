import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Section } from '@/components/layout/Section'
import { useHighlights } from '@/features/products/api/queries'
import { DessertRail } from '@/features/products/components/DessertRail'

import { whatsBaking } from '../content/homeContent'

/**
 * "What's Baking" — this week's selection, shown as a scrolling rail rather
 * than a grid.
 *
 * Deliberately different from Best Sellers directly above it: overlaid captions
 * on a scroll-snapping rail read as a counter display, not a second catalogue.
 * Two adjacent sections that look the same waste the reader's attention.
 */
export function WhatsBaking() {
  const { data, error, isPending, isError } = useHighlights(6)

  return (
    <Section
      eyebrow={whatsBaking.eyebrow}
      title={whatsBaking.title}
      description={whatsBaking.description}
      action={
        <Link to="/shop" className="category-section__all">
          See the full counter
        </Link>
      }
    >
      {isError ? (
        <ErrorState
          bare
          size="sm"
          error={error}
          title="We couldn't load this week's bakes"
          description="Please refresh, or browse the full shop."
          showHomeLink={false}
        />
      ) : (
        <DessertRail
          products={data ?? []}
          loading={isPending}
          label="This week's bakes, scrollable"
        />
      )}
    </Section>
  )
}
