import { QuoteIcon } from '@/components/icons'
import { Section } from '@/components/layout/Section'
import { Badge, Card } from '@/components/ui'
import { demoTestimonials } from '../content/homeContent'

import './testimonials.css'

/**
 * The reviews section.
 *
 * **Every quote here is placeholder text.** No genuine customer feedback has
 * been collected, so none is shown. The section carries a visible notice, each
 * card is labelled "Sample", and the quotes themselves are bracketed — three
 * independent signals, because a fabricated review that reads as real is
 * dishonest to customers whether or not it was meant that way.
 *
 * Replaced by the `testimonials` collection, which only holds real published
 * reviews.
 */
export function Testimonials() {
  return (
    <Section
      title="What our customers say"
      eyebrow="Kind words"
      tone="surface"
      action={<Badge tone="blue">Sample content</Badge>}
    >
      <p className="testimonials__notice">
        These are placeholder reviews used to design this section. Real customer reviews will
        replace them once they have been collected.
      </p>

      <ul className="testimonials__list" role="list">
        {demoTestimonials.map((testimonial) => (
          <li key={testimonial.id}>
            <Card tone="cream" className="testimonial">
              <span className="testimonial__mark" aria-hidden="true">
                <QuoteIcon />
              </span>

              <blockquote className="testimonial__quote">{testimonial.quote}</blockquote>

              <footer className="testimonial__footer">
                <span className="testimonial__attribution">{testimonial.attribution}</span>
                <Badge tone="neutral" size="sm">
                  Sample
                </Badge>
              </footer>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  )
}
