import { z } from 'zod'

import { splitName } from '@/features/auth/types'

import type { PickupSlot } from './types'

/**
 * The checkout form.
 *
 * ## Six fields, and no address
 *
 * Name, email, phone, when to collect, an optional note, and consent. There is
 * no shipping address and no billing address, because this bakery does not
 * post cakes — asking for one would be a form field with nowhere to send
 * anything, and a whole class of validation to maintain for a value nobody
 * would ever read.
 *
 * ## The rules that depend on the shop
 *
 * How much notice the bakehouse needs, and whether it publishes collection
 * windows, are answers only the server has. They arrive with the quote, so the
 * schema is **built from them** rather than hard-coding a lead time that would
 * drift from the one the server enforces. The form is rendered only once that
 * quote exists, so the values are always real.
 *
 * The server checks all of this again regardless. Validation here exists to
 * give a fast, specific answer next to the field — not to be the thing that
 * makes the rule true.
 */

/** `Date` → the `YYYY-MM-DDTHH:mm` a `datetime-local` input wants, in local time. */
export function toLocalInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')

  return [
    `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

/** The earliest moment the bakehouse could have something ready. */
export function earliestPickup(leadTimeHours: number, now: Date = new Date()): Date {
  const earliest = new Date(now.getTime() + leadTimeHours * 60 * 60 * 1000)
  // Rounded up to the next quarter hour: "the 14th at 09:37" is not a time
  // anybody means, and it makes the input's `min` read like a real opening.
  earliest.setMinutes(Math.ceil(earliest.getMinutes() / 15) * 15, 0, 0)
  return earliest
}

export interface CheckoutFormRules {
  leadTimeHours: number
  slots: readonly PickupSlot[]
  /** Fixed at first render so validation cannot drift as the page sits open. */
  now?: Date
}

const baseSchema = z.object({
  /*
   * One name field, split on the way out. People have one name; forms that
   * demand a surname turn away everybody who has only one, and the order slip
   * reads better as "Aanya S." than as a full name — so the split happens here
   * rather than being asked of the customer.
   */
  name: z.string().trim().min(1, 'Please tell us your name.').max(120, 'That name is too long.'),
  email: z
    .string()
    .trim()
    .min(1, 'We need an email address so we can reach you about this order.')
    .max(320, 'That email address is too long.')
    .regex(/^[^\s@]+@[^\s@.]+\.[^\s@]+$/, 'That does not look like an email address.'),
  phone: z
    .string()
    .trim()
    .min(1, 'We need a number to call you on when your order is ready.')
    .max(32, 'That phone number is too long.')
    .refine(
      (value) => value.replace(/\D/g, '').length >= 7 && /^[\d\s+()\-.]+$/.test(value),
      'Please give a phone number we can reach you on.',
    ),
  /** `''` when the shop publishes no windows and a date is typed instead. */
  pickupSlotId: z.string().max(64),
  /** `''` when a published window was chosen instead. Local `YYYY-MM-DDTHH:mm`. */
  pickupDate: z.string().max(32),
  note: z.string().trim().max(1000, 'Please keep the note under 1000 characters.'),
  marketingOptIn: z.boolean(),
})

export type CheckoutFormValues = z.input<typeof baseSchema>

export function buildCheckoutFormSchema(rules: CheckoutFormRules) {
  const now = rules.now ?? new Date()
  const earliest = earliestPickup(rules.leadTimeHours, now)
  const hasSlots = rules.slots.length > 0

  return baseSchema
    .superRefine((values, ctx) => {
      if (hasSlots) {
        if (values.pickupSlotId.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['pickupSlotId'],
            message: 'Choose when you would like to collect your order.',
          })
        }
        return
      }

      if (values.pickupDate.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupDate'],
          message: 'Choose when you would like to collect your order.',
        })
        return
      }

      const chosen = new Date(values.pickupDate)
      if (Number.isNaN(chosen.getTime())) {
        ctx.addIssue({ code: 'custom', path: ['pickupDate'], message: 'That is not a valid time.' })
        return
      }

      if (chosen.getTime() < earliest.getTime()) {
        const days = Math.round(rules.leadTimeHours / 24)
        ctx.addIssue({
          code: 'custom',
          path: ['pickupDate'],
          message:
            rules.leadTimeHours >= 24
              ? `We need at least ${String(days)} day${days === 1 ? '' : 's'}' notice — please choose a later time.`
              : `We need at least ${String(rules.leadTimeHours)} hours' notice — please choose a later time.`,
        })
      }
    })
    .transform((values) => {
      const { firstName, lastName } = splitName(values.name)
      const slot = rules.slots.find((candidate) => candidate.id === values.pickupSlotId)

      return {
        customer: {
          firstName,
          ...(lastName === undefined ? {} : { lastName }),
          email: values.email.toLowerCase(),
          phone: values.phone,
          marketingOptIn: values.marketingOptIn,
        },
        pickup: {
          /*
           * A chosen slot carries its own date; the server takes the slot's,
           * not ours, because that is the window the bakehouse actually
           * staffed. Sending both keeps the request honest about what was
           * picked.
           */
          date: slot === undefined ? new Date(values.pickupDate).toISOString() : slot.date,
          ...(slot === undefined ? {} : { slotId: slot.id }),
        },
        ...(values.note.length === 0 ? {} : { note: values.note }),
      }
    })
}

export type CheckoutFormOutput = z.output<ReturnType<typeof buildCheckoutFormSchema>>

export const emptyCheckoutForm: CheckoutFormValues = {
  name: '',
  email: '',
  phone: '',
  pickupSlotId: '',
  pickupDate: '',
  note: '',
  marketingOptIn: false,
}
