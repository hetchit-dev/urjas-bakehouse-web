/**
 * Editable homepage copy.
 *
 * **All of this is placeholder content.** Nothing here states a fact about
 * Urja, the bakehouse, its history, its location or its customers, because none
 * of that has been supplied. Where a real detail belongs, the text is written
 * in [square brackets] so it is obvious on the page that it still needs
 * writing — scaffolding should look like scaffolding.
 *
 * Short evocative lines are drawn from the brand's own material in
 * `Assets/Website plan.png` and `Assets/Color codes.png`; they describe tone,
 * not facts.
 *
 * At the CMS phase this module is replaced by `content_blocks` documents keyed
 * `home.*` (see docs/APPWRITE_SETUP.md §5.11). The shape below is deliberately
 * the shape those payloads will take, so components will not change.
 */

export interface StoryBlock {
  eyebrow: string
  title: string
  /** Short lead line. Tone only — never a factual claim. */
  lead: string
  /** Paragraphs still to be written. Rendered in a visibly "needs copy" style. */
  draftParagraphs: readonly string[]
  cta?: { label: string; to: string }
}

export interface Quality {
  id: string
  label: string
  description: string
}

export interface Testimonial {
  id: string
  /** Placeholder quote. Never presented as a real customer's words. */
  quote: string
  /** Placeholder attribution. */
  attribution: string
  rating: number
}

export const whosUrja: StoryBlock = {
  eyebrow: 'Who we are',
  title: "Who's Urja?",
  lead: 'A baker who believes every dessert should feel like a small celebration.',
  draftParagraphs: [
    "[Urja's story goes here — how she started baking, what she trained in, and what made her open the bakehouse.]",
    '[A second short paragraph: what she loves making most, and what a customer can expect when they order.]',
  ],
  cta: { label: 'Read her story', to: '/about' },
}

export const aboutBakehouse: StoryBlock = {
  eyebrow: 'The bakehouse',
  title: "About Urja's Bakehouse",
  lead: 'Small batches, no preservatives, and everything finished by hand.',
  draftParagraphs: [
    '[Describe the bakehouse here — when it opened, what makes it different, and how orders are baked.]',
    '[A second paragraph about ingredients, sourcing, or the approach to custom orders.]',
  ],
  cta: { label: 'More about us', to: '/about' },
}

/** The four qualities from the website plan's badge row. */
export const qualities: readonly Quality[] = [
  {
    id: 'small-batch',
    label: 'Small Batch',
    description: 'Baked in small runs, never mass produced',
  },
  {
    id: 'quality-ingredients',
    label: 'Quality Ingredients',
    description: 'Chosen carefully, always fresh',
  },
  {
    id: 'handmade',
    label: 'Handmade',
    description: 'Finished by hand, every single order',
  },
  {
    id: 'pickup-only',
    label: 'Pickup Only',
    description: 'Collected fresh from the bakehouse',
  },
]

/**
 * DEMO TESTIMONIALS — not real reviews.
 *
 * These exist so the section's layout can be designed and reviewed. They are
 * rendered with a visible "sample content" notice and each card is labelled, so
 * no visitor could mistake them for genuine feedback. They are replaced by the
 * `testimonials` collection, which only ever holds real, published reviews.
 */
export const demoTestimonials: readonly Testimonial[] = [
  {
    id: 'demo-1',
    quote: '[Sample review text — a real customer quote will appear here once reviews are collected.]',
    attribution: '[Customer name]',
    rating: 5,
  },
  {
    id: 'demo-2',
    quote: '[Sample review text — placeholder copy used to design this section.]',
    attribution: '[Customer name]',
    rating: 5,
  },
  {
    id: 'demo-3',
    quote: '[Sample review text — no genuine review is shown on this page yet.]',
    attribution: '[Customer name]',
    rating: 5,
  },
]

export const celebrationCakes = {
  eyebrow: 'Made to order',
  title: 'Celebration cakes, built around your day',
  lead: 'Choose a flavour, choose a size, add a message. We bake it fresh for your collection date.',
  note: '[Add lead time and ordering notes here.]',
  cta: { label: 'Explore cakes', to: '/cakes' },
} as const

export const whatsBaking = {
  eyebrow: 'Fresh this week',
  title: "What's Baking",
  description: 'A rotating selection from the counter. Availability changes week to week.',
} as const

export const finalCta = {
  title: 'Something sweet, ready when you are',
  lead: 'Order online and collect from the bakehouse.',
  primary: { label: 'Shop Desserts', to: '/shop' },
  secondary: { label: 'Ask a question', to: '/contact' },
} as const

export const socialCta = {
  eyebrow: 'Follow along',
  title: 'See what comes out of the oven',
  lead: '[Add a line about what you post — behind the scenes, new flavours, weekly specials.]',
} as const
