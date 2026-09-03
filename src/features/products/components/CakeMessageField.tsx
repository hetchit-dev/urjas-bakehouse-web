import { Textarea } from '@/components/ui'

interface CakeMessageFieldProps {
  value: string
  onChange: (message: string) => void
  /** From `product.messageMaxLength` — what the bakehouse can actually pipe. */
  maxLength: number
  disabled?: boolean
  className?: string
}

/**
 * The optional message piped onto a cake.
 *
 * Optional in the real sense: it is labelled optional, it never blocks Add to
 * Cart, and an empty field is a valid cake. It is rendered only when the
 * product sets `allowsMessage`, so a product with nowhere to put a message
 * never offers one.
 *
 * The limit comes from the product rather than a constant here, because it is a
 * fact about what fits on that cake. `maxLength` on the field caps typing, and
 * the live counter means the customer sees the limit approaching instead of
 * discovering it when the next keystroke does nothing.
 */
export function CakeMessageField({
  value,
  onChange,
  maxLength,
  disabled = false,
  className,
}: CakeMessageFieldProps) {
  return (
    <Textarea
      label="Message on the cake"
      optional
      showCount
      rows={2}
      maxLength={maxLength}
      value={value}
      disabled={disabled}
      hint={`Piped by hand, up to ${String(maxLength)} characters. Leave blank for no message.`}
      placeholder="Happy Birthday Aanya"
      onChange={(event) => {
        onChange(event.target.value)
      }}
      {...(className !== undefined ? { className } : {})}
    />
  )
}
