/**
 * Decorative flourishes for the hero.
 *
 * All CSS and hand-drawn SVG — no artwork, no imagery. Everything here is
 * `aria-hidden`: it carries no information, and a screen reader announcing
 * "sprinkle" would be noise.
 */

/** Scattered sprinkles. Positioned by the stylesheet, not by these coordinates. */
export function Sprinkles({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M14 26h8" transform="rotate(-25 18 26)" />
        <path d="M52 14h8" transform="rotate(35 56 14)" />
        <path d="M96 34h8" transform="rotate(-15 100 34)" />
        <path d="M24 74h8" transform="rotate(50 28 74)" />
        <path d="M74 92h8" transform="rotate(-40 78 92)" />
        <path d="M104 78h8" transform="rotate(20 108 78)" />
      </g>
      <g fill="currentColor">
        <circle cx="38" cy="48" r="2.5" />
        <circle cx="86" cy="60" r="2" />
        <circle cx="60" cy="104" r="2.5" />
      </g>
    </svg>
  )
}

/**
 * A scalloped edge, echoing the trim on a cake stand or a paper doily. Sits at
 * the bottom of the hero so the section ends in something handmade rather than
 * a straight rule.
 */
export function ScallopedEdge({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 12"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 12V6c5 0 5-6 10-6s5 6 10 6 5-6 10-6 5 6 10 6 5-6 10-6 5 6 10 6 5-6 10-6 5 6 10 6 5-6 10-6 5 6 10 6 5-6 10-6 5 6 10 6v6Z"
        fill="currentColor"
      />
    </svg>
  )
}

/** A hand-drawn underline for the emphasised word in the headline. */
export function HeadlineUnderline({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 8.5c34-4.5 68-6 98-5.5s52 2.5 96 4"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}
