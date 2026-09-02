/**
 * Site-wide business details.
 *
 * These are **placeholders**. No real address, opening hours, email address or
 * social account has been invented — the bracketed strings are meant to be
 * visible, so nobody mistakes scaffolding for confirmed information.
 *
 * At the CMS phase this module is replaced by a `site_settings` query (see
 * docs/APPWRITE_SETUP.md §5.13), which carries exactly these fields. Consumers
 * read them through `useSiteSettings()` at that point; the shape stays the same,
 * so components will not need to change.
 */

export interface SiteSettings {
  name: string
  tagline: string
  /** Street address customers collect from. */
  pickupLocation: string
  /** Opening hours, as a display string. */
  businessHours: string
  contactEmail: string
  contactPhone: string | null
  social: {
    instagram: string | null
    facebook: string | null
  }
}

export const siteConfig: SiteSettings = {
  name: "Urja's Bakehouse",
  tagline: 'Small-batch bakes, handmade with care. Pickup only.',

  // Bracketed on purpose — awaiting confirmed business details.
  pickupLocation: '[Pickup location]',
  businessHours: '[Business hours]',
  contactEmail: '[Contact email]',
  contactPhone: null,

  // `null` renders a non-interactive placeholder. Once a URL is set here (or
  // arrives from the CMS) it automatically becomes a real link.
  social: {
    instagram: null,
    facebook: null,
  },
}
