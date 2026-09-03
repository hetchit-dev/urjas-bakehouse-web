import { isAppwriteConfigured } from '@/lib/appwrite/config'
import { optionalEnv } from '@/lib/env'

/**
 * Where catalogue data comes from.
 *
 * `development` reads the in-memory fixtures in `features/*&#47;data`. They are
 * invented — illustrative prices, invented stock levels, no photography — so
 * every surface that renders them shows a visible notice. Nothing about this
 * mode is allowed to look like real shop data.
 */
export type CatalogSource = 'appwrite' | 'development'

/**
 * Resolves the source once, at module load.
 *
 * The default is the honest one: use Appwrite whenever it is configured, and
 * fall back to fixtures only when it is not. In particular, a *configured but
 * empty* project shows an empty shop rather than quietly substituting invented
 * products — an empty catalogue is a true statement about the shop, and fake
 * products presented as real would not be.
 *
 * `VITE_CATALOG_SOURCE=development` overrides that, which is what makes the
 * listing and detail pages reviewable before the catalogue has been seeded. It
 * has to be asked for explicitly, and it is loudly labelled on screen.
 */
function resolveCatalogSource(): CatalogSource {
  const requested = optionalEnv('VITE_CATALOG_SOURCE', '').trim().toLowerCase()

  if (requested === 'development') return 'development'
  if (requested === 'appwrite') return 'appwrite'

  return isAppwriteConfigured() ? 'appwrite' : 'development'
}

export const catalogSource: CatalogSource = resolveCatalogSource()

/** True when the visible catalogue is invented fixture data. */
export const isDevelopmentCatalog = catalogSource === 'development'

/** Why the fixtures are in use, for the on-screen notice. */
export const developmentCatalogReason: string = isAppwriteConfigured()
  ? 'VITE_CATALOG_SOURCE is set to "development", so the live Appwrite catalogue is being ignored.'
  : 'Appwrite is not configured in this environment, so there is no live catalogue to read.'
