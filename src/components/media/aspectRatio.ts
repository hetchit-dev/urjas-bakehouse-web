/**
 * Named aspect ratios.
 *
 * Slots use a named ratio rather than a raw number so that every product card
 * on the site is the same shape, and so a ratio can be changed in one place
 * when the real photography arrives.
 */
export const ASPECT_RATIOS = {
  square: 1, // product cards, thumbnails
  portrait: 3 / 4, // tall product shots
  landscape: 4 / 3, // category tiles
  wide: 16 / 9, // heroes, banners
  ultrawide: 21 / 9, // full-bleed section breaks
  golden: 1.618,
} as const

export type AspectRatioName = keyof typeof ASPECT_RATIOS

/** A named ratio, or an explicit width ÷ height number. */
export type AspectRatioValue = AspectRatioName | number

export function resolveAspectRatio(ratio: AspectRatioValue): number {
  return typeof ratio === 'number' ? ratio : ASPECT_RATIOS[ratio]
}
