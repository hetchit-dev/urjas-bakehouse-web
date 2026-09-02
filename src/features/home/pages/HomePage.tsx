import { BestSellers } from '../components/BestSellers'
import { Hero } from '../components/Hero'
import { ShopByCategory } from '../components/ShopByCategory'

/**
 * The homepage.
 *
 * Sections are added one at a time as they are built. Still to come, per
 * `Assets/Website plan.png`: "Who's Urja?", the trust badges row, "About Urja's
 * Bakehouse", and testimonials.
 */
export function HomePage() {
  return (
    <>
      <Hero />
      <ShopByCategory />
      <BestSellers />
    </>
  )
}
