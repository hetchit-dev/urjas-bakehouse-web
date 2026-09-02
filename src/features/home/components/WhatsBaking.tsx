import { Link } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Section } from '@/components/layout/Section'
import { productRepository } from '@/features/products/api/productRepository'
import { DessertRail } from '@/features/products/components/DessertRail'
import { useAsyncData } from '@/lib/useAsyncData'

import { whatsBaking } from '../content/homeContent'

const loadHighlights = () => productRepository.listHighlights(6)

/**
 * "What's Baking" — this week's selection, shown as a scrolling rail rather
 * than a grid.
 *
 * Deliberately different from Best Sellers directly above it: overlaid captions
 * on a scroll-snapping rail read as a counter display, not a second catalogue.
 * Two adjacent sections that look the same waste the reader's attention.
 */
export function WhatsBaking() {
  const { status, data, error } = useAsyncData(loadHighlights)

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
      {status === 'error' ? (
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
          loading={status === 'loading'}
          label="This week's bakes, scrollable"
        />
      )}
    </Section>
  )
}
