export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonClassNameOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  className?: string | undefined
}

/**
 * Builds the button class list.
 *
 * Kept apart from the component so a `<Link>` can be styled as a button without
 * nesting one element inside the other. A link that looks like a button must
 * stay an anchor, so it keeps link semantics, middle-click and "open in new
 * tab" — wrapping it in a `<button>` would break all three.
 */
export function buttonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonClassNameOptions = {}): string {
  return ['btn', `btn--${variant}`, `btn--${size}`, fullWidth ? 'btn--full' : null, className]
    .filter(Boolean)
    .join(' ')
}
