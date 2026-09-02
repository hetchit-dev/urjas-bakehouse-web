/**
 * Breakpoint values for JavaScript (media query hooks, resize logic).
 *
 * These mirror the `--breakpoint-*` custom properties in `tokens.css`. CSS
 * cannot read custom properties inside a media query, so the values are
 * necessarily written twice — change both together.
 */
export const breakpoints = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 900,
  xl: 1200,
  '2xl': 1440,
} as const

export type Breakpoint = keyof typeof breakpoints

/** `media.md` → `(min-width: 768px)`, for use with `window.matchMedia`. */
export const media = {
  xs: `(min-width: ${breakpoints.xs}px)`,
  sm: `(min-width: ${breakpoints.sm}px)`,
  md: `(min-width: ${breakpoints.md}px)`,
  lg: `(min-width: ${breakpoints.lg}px)`,
  xl: `(min-width: ${breakpoints.xl}px)`,
  '2xl': `(min-width: ${breakpoints['2xl']}px)`,
} as const satisfies Record<Breakpoint, string>
