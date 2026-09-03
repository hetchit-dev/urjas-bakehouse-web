/**
 * Inline icon set.
 *
 * Hand-drawn rather than pulled from an icon package: the site needs about a
 * dozen glyphs, and a dependency would ship far more than that. Every icon
 * inherits `currentColor`, sizes from its container, and is hidden from
 * assistive technology — the control around it carries the accessible name.
 *
 * Stroke weight and rounded caps are chosen to match the soft, handcrafted feel
 * of the brand.
 */

interface IconProps {
  className?: string
}

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

export function SearchIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  )
}

export function UserIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.75 20a7.25 7.25 0 0 1 14.5 0" />
    </svg>
  )
}

export function CartIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 4.5h2l2.2 9.6h9.1l1.9-6.9H6.4" />
      <circle cx="9.5" cy="19" r="1.4" />
      <circle cx="16.5" cy="19" r="1.4" />
    </svg>
  )
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function MapPinIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 21s6.5-5.4 6.5-10.2a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.4" />
    </svg>
  )
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.5V12l3 1.8" />
    </svg>
  )
}

export function MailIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.25" y="5.5" width="17.5" height="13" rx="2.5" />
      <path d="m4.5 7.5 7.5 5.25L19.5 7.5" />
    </svg>
  )
}

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function FacebookIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M14.5 8.5h2.25M14.5 21v-9.5c0-1.5.9-2.5 2.4-2.5" />
      <path d="M11 12.5h5.5" />
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    </svg>
  )
}

export function SparkleIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3.5c.9 4.3 2.3 5.7 6.6 6.6-4.3.9-5.7 2.3-6.6 6.6-.9-4.3-2.3-5.7-6.6-6.6 4.3-.9 5.7-2.3 6.6-6.6Z" />
      <path d="M18.5 16.5c.4 1.9 1 2.5 2.9 2.9-1.9.4-2.5 1-2.9 2.9-.4-1.9-1-2.5-2.9-2.9 1.9-.4 2.5-1 2.9-2.9Z" />
    </svg>
  )
}

export function LeafIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20 4c0 9-5.5 13.5-11 13.5A5 5 0 0 1 4 12.5C4 7 8.5 4 20 4Z" />
      <path d="M4.5 20C7 15 11 11.5 16 9.5" />
    </svg>
  )
}

export function HandHeartIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 10.5s-3-2-3-4a1.9 1.9 0 0 1 3-1.4 1.9 1.9 0 0 1 3 1.4c0 2-3 4-3 4Z" />
      <path d="M4 20.5v-5.8a2 2 0 0 1 2-2h1.6l2.2 2.2h3.4a1.4 1.4 0 0 1 0 2.8h-2.4" />
      <path d="M20 14.5c0 3.3-2.7 6-6 6H8" />
    </svg>
  )
}

export function BagIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 8h14l-1.1 11.2a1.8 1.8 0 0 1-1.8 1.6H7.9a1.8 1.8 0 0 1-1.8-1.6Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  )
}

export function QuoteIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className={className}>
      <path d="M9.2 5.5c-3 1.6-4.9 4.3-4.9 7.7 0 3.1 1.8 5.3 4.3 5.3 2 0 3.5-1.5 3.5-3.4 0-1.9-1.3-3.3-3.1-3.3-.3 0-.7 0-1 .2.4-1.7 1.6-3.2 3.3-4.3ZM19.2 5.5c-3 1.6-4.9 4.3-4.9 7.7 0 3.1 1.8 5.3 4.3 5.3 2 0 3.5-1.5 3.5-3.4 0-1.9-1.3-3.3-3.1-3.3-.3 0-.7 0-1 .2.4-1.7 1.6-3.2 3.3-4.3Z" />
    </svg>
  )
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  )
}

export function NoShippingIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 7.5h9v8h-9zM12.5 10.5h4l3 3v2h-7z" />
      <circle cx="7" cy="18" r="1.6" />
      <circle cx="16.5" cy="18" r="1.6" />
      <path d="M2.5 2.5l19 19" stroke="currentColor" strokeWidth="2.1" />
    </svg>
  )
}

/* ---------------------------------------------------------------------------
   Admin navigation

   Drawn on the same 24×24 grid at the same stroke weight as the storefront set,
   so the admin panel reads as the same product rather than a bolted-on tool.
   --------------------------------------------------------------------------- */

export function GridIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
    </svg>
  )
}

export function ReceiptIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 20.5z" />
      <path d="M9.5 9h5M9.5 13h5" />
    </svg>
  )
}

export function CakeIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3v2.5" />
      <path d="M4.5 20.5v-6a2.5 2.5 0 0 1 2.5-2.5h10a2.5 2.5 0 0 1 2.5 2.5v6z" />
      <path d="M4.5 16.5c1.9 0 1.9-1.5 3.75-1.5s1.85 1.5 3.75 1.5 1.9-1.5 3.75-1.5 1.85 1.5 3.75 1.5" />
    </svg>
  )
}

export function TagIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M11.3 3.5H20v8.7l-8.6 8.6a1.6 1.6 0 0 1-2.3 0l-6.4-6.4a1.6 1.6 0 0 1 0-2.3z" />
      <circle cx="16" cy="8" r="1.5" />
    </svg>
  )
}

export function BoxesIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="12.5" width="8" height="8" rx="1.6" />
      <rect x="12.5" y="12.5" width="8" height="8" rx="1.6" />
      <rect x="8" y="3.5" width="8" height="8" rx="1.6" />
    </svg>
  )
}

export function DocumentIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13.5 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5z" />
      <path d="M13.5 3.5v5h5" />
      <path d="M9 13h6M9 16.5h4" />
    </svg>
  )
}

export function SettingsIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
    </svg>
  )
}

export function SignOutIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M14.5 4.5H7A1.5 1.5 0 0 0 5.5 6v12A1.5 1.5 0 0 0 7 19.5h7.5" />
      <path d="M11 12h9.5M17.5 8.5 21 12l-3.5 3.5" />
    </svg>
  )
}

export function ExternalLinkIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13.5 4.5H19.5v6" />
      <path d="m19.5 4.5-8 8" />
      <path d="M17.5 14v4.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V8A1.5 1.5 0 0 1 6 6.5h4.5" />
    </svg>
  )
}
