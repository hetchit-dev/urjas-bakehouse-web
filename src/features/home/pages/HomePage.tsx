import { BestSellers } from '../components/BestSellers'
import { CelebrationCakesCta } from '../components/CelebrationCakesCta'
import { FinalCta } from '../components/FinalCta'
import { Hero } from '../components/Hero'
import { PickupOnly } from '../components/PickupOnly'
import { QualitiesStrip } from '../components/QualitiesStrip'
import { ShopByCategory } from '../components/ShopByCategory'
import { SocialCta } from '../components/SocialCta'
import { StorySection } from '../components/StorySection'
import { Testimonials } from '../components/Testimonials'
import { WhatsBaking } from '../components/WhatsBaking'
import { aboutBakehouse, whosUrja } from '../content/homeContent'

/**
 * The homepage.
 *
 * Section order is built around alternating rhythm rather than grouping like
 * with like: browse (categories, best sellers, what's baking) → a dark break
 * for celebration cakes → story (Urja, qualities, the bakehouse) → the
 * practical pickup notice → social proof → close.
 *
 * Backgrounds alternate cream / warm white / pink so no two adjacent sections
 * share a ground, and the one dark band falls near the middle where the page
 * would otherwise sag.
 */
export function HomePage() {
  return (
    <>
      <Hero />
      <ShopByCategory />
      <BestSellers />
      <WhatsBaking />
      <CelebrationCakesCta />

      <StorySection
        block={whosUrja}
        imageAlt="Urja, baker and founder of Urja's Bakehouse"
        imageSide="start"
        imageRatio="portrait"
        tone="wall"
      />

      <QualitiesStrip />

      <StorySection
        block={aboutBakehouse}
        imageAlt="Exterior of Urja's Bakehouse"
        imageSide="end"
        imageRatio="landscape"
        tone="cream"
      />

      <PickupOnly />
      <Testimonials />
      <SocialCta />
      <FinalCta />
    </>
  )
}
