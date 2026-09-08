import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button, Checkbox, Input, Select, Textarea } from '@/components/ui'
import { NoShippingIcon } from '@/components/icons'
import { formatMoney } from '@/lib/format/money'
import { formatDateTime } from '@/lib/format/date'

import { buildCheckoutFormSchema, earliestPickup, emptyCheckoutForm, toLocalInputValue } from '../formSchema'
import type { CheckoutFormOutput, CheckoutFormValues } from '../formSchema'
import type { CheckoutQuote } from '../types'

import './checkout.css'

interface CheckoutFormProps {
  quote: CheckoutQuote
  /** Prefill for a signed-in customer. Absent fields are simply left blank. */
  defaults?: Partial<CheckoutFormValues>
  onSubmit: (values: CheckoutFormOutput) => void
  submitting: boolean
  /** A failure from the server, keyed by the same paths the request used. */
  serverErrors?: Readonly<Record<string, string>>
}

/** `customer.email` → `email`; the server names fields by request path. */
const FIELD_FOR_PATH: Record<string, keyof CheckoutFormValues> = {
  'customer.firstName': 'name',
  'customer.lastName': 'name',
  'customer.email': 'email',
  'customer.phone': 'phone',
  'pickup.date': 'pickupDate',
  'pickup.slotId': 'pickupSlotId',
  note: 'note',
}

/**
 * The checkout form.
 *
 * ## No address, of any kind
 *
 * Six fields: who you are, how to reach you, when you are collecting, and
 * anything we should know. There is no shipping address because nothing is
 * shipped, and no billing address because Stripe collects whatever the card
 * network needs on its own page — asking here would be a second copy of a form
 * Stripe already renders better.
 *
 * ## The rules come from the server
 *
 * How much notice the bakehouse needs, whether it publishes collection windows,
 * where collection happens, and whether cards are accepted at all — every one
 * of those arrives with the quote. None is hard-coded, so turning payments on
 * or publishing pickup slots changes this page without touching it.
 *
 * ## Validation here is a courtesy
 *
 * Everything checked below is checked again server-side, against the catalogue
 * and the clock, by the function that actually creates the order. This exists
 * to answer next to the field instead of after a round trip — not to be the
 * thing that makes the rule true.
 */
export function CheckoutForm({
  quote,
  defaults,
  onSubmit,
  submitting,
  serverErrors,
}: CheckoutFormProps) {
  const slots = quote.pickup.slots
  const hasSlots = slots.length > 0

  /*
   * Built once. `now` is captured with it so a page left open for an hour does
   * not start moving its own "earliest pickup" underneath the customer while
   * they type — the server has the final say on the clock either way.
   */
  const schema = useMemo(
    () => buildCheckoutFormSchema({ leadTimeHours: quote.pickup.leadTimeHours, slots }),
    [quote.pickup.leadTimeHours, slots],
  )

  const earliest = useMemo(
    () => earliestPickup(quote.pickup.leadTimeHours),
    [quote.pickup.leadTimeHours],
  )

  const form = useForm<CheckoutFormValues, unknown, CheckoutFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { ...emptyCheckoutForm, ...defaults },
    mode: 'onTouched',
  })

  const { formState, handleSubmit, register, reset, setError } = form

  /*
   * Prefill arrives after the session and profile queries settle, which is
   * usually after first paint. `reset` rather than `setValue` so the form's
   * pristine state is the prefilled one — otherwise the page opens "dirty" and
   * an unsaved-changes guard would fire on a form nobody has touched.
   */
  useEffect(() => {
    if (defaults === undefined) return
    reset({ ...emptyCheckoutForm, ...defaults }, { keepDirtyValues: true })
  }, [defaults, reset])

  useEffect(() => {
    if (serverErrors === undefined) return

    for (const [path, message] of Object.entries(serverErrors)) {
      const field = FIELD_FOR_PATH[path]
      if (field !== undefined) setError(field, { type: 'server', message })
    }
  }, [serverErrors, setError])

  const errors = formState.errors
  const payByCard = quote.payment.provider === 'stripe'

  return (
    <form
      className="checkout-form"
      /*
       * `handleSubmit` returns a promise, which a DOM event handler must not.
       * Voiding it is the honest wrapper: nothing awaits a submit handler, and
       * failures are already surfaced through the form's own error state.
       */
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
      noValidate
    >
      <fieldset className="checkout-fieldset">
        <legend className="checkout-fieldset__legend">Your details</legend>

        <Input
          label="Name"
          autoComplete="name"
          required
          {...register('name')}
          {...(errors.name?.message !== undefined ? { error: errors.name.message } : {})}
        />

        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          hint="So we can reach you about this order."
          required
          {...register('email')}
          {...(errors.email?.message !== undefined ? { error: errors.email.message } : {})}
        />

        <Input
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          hint="We’ll call or text you when your order is ready."
          required
          {...register('phone')}
          {...(errors.phone?.message !== undefined ? { error: errors.phone.message } : {})}
        />
      </fieldset>

      <fieldset className="checkout-fieldset">
        <legend className="checkout-fieldset__legend">Pickup</legend>

        <p className="checkout-pickup__where">
          <NoShippingIcon className="checkout-pickup__icon" />
          <span>
            <strong>Collection only.</strong>{' '}
            {quote.pickup.location !== undefined ? (
              <>Collect from {quote.pickup.location}.</>
            ) : (
              <>We’ll confirm exactly where to collect from when we get in touch.</>
            )}
          </span>
        </p>

        {hasSlots ? (
          <Select
            label="Pickup time"
            placeholder="Choose a collection window"
            required
            {...register('pickupSlotId')}
            {...(errors.pickupSlotId?.message !== undefined
              ? { error: errors.pickupSlotId.message }
              : {})}
          >
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {formatDateTime(slot.date)} — {slot.label}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            label="Pickup date and time"
            type="datetime-local"
            required
            min={toLocalInputValue(earliest)}
            hint={`We need at least ${String(quote.pickup.leadTimeHours)} hours’ notice, so the earliest is ${formatDateTime(earliest.toISOString())}.`}
            {...register('pickupDate')}
            {...(errors.pickupDate?.message !== undefined
              ? { error: errors.pickupDate.message }
              : {})}
          />
        )}
      </fieldset>

      <fieldset className="checkout-fieldset">
        <legend className="checkout-fieldset__legend">Anything else</legend>

        <Textarea
          label="Order notes"
          optional
          rows={3}
          maxLength={1000}
          hint="Allergies, a collection time that needs flexibility, anything we should know."
          {...register('note')}
          {...(errors.note?.message !== undefined ? { error: errors.note.message } : {})}
        />

        <Checkbox
          label="Email me about new bakes and seasonal specials"
          description="Occasional. Unsubscribe any time."
          {...register('marketingOptIn')}
        />
      </fieldset>

      <div className="checkout-form__submit">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={payByCard ? 'Taking you to payment' : 'Placing your order'}
        >
          {payByCard
            ? `Pay ${formatMoney(quote.totals.totalCents, quote.totals.currency)}`
            : `Place order · ${formatMoney(quote.totals.totalCents, quote.totals.currency)}`}
        </Button>

        <p className="checkout-form__reassurance">
          {payByCard
            ? 'You’ll pay securely on Stripe. We never see your card details.'
            : 'Pay when you collect. We’ll be in touch to confirm.'}
        </p>
      </div>
    </form>
  )
}
