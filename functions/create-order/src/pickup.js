/**
 * When the order can be collected.
 *
 * Pickup is the only fulfilment this bakehouse offers, so the date is not a
 * preference — it is part of what makes the order possible. A cake ordered for
 * this evening is one nobody can bake.
 *
 * Slots are optional by design. `pickup_slots` is provisioned but may be empty,
 * and a shop with no published slots should still be able to take an order for
 * a date and time. When a slot **is** named it becomes authoritative: the
 * window text on the order comes from the slot row, never from the browser, so
 * a receipt cannot claim a collection window the bakehouse never offered.
 */

import { LIMITS } from './config.js'
import { badRequest } from './http.js'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** "9:00 AM – 12:00 PM", or the slot's own label when it has one. */
function windowLabel(slot) {
  const label = typeof slot.label === 'string' ? slot.label.trim() : ''
  if (label.length > 0) return label.slice(0, 64)

  const start = typeof slot.startTime === 'string' ? slot.startTime : ''
  const end = typeof slot.endTime === 'string' ? slot.endTime : ''
  return start.length > 0 && end.length > 0 ? `${start}–${end}` : ''
}

/**
 * Checks the requested pickup against the shop's lead time and, when given, a
 * published slot.
 *
 * Returns the fields to stamp on the order plus the slot row itself, so the
 * writer can book capacity in the same transaction that creates the order.
 */
export async function resolvePickup(tables, config, settings, pickup, { now = new Date() } = {}) {
  const leadHours = settings.leadTimeHours ?? LIMITS.defaultLeadTimeHours
  const earliest = new Date(now.getTime() + leadHours * HOUR_MS)
  const latest = new Date(now.getTime() + LIMITS.maxPickupDaysAhead * DAY_MS)

  if (pickup.date === undefined) {
    throw badRequest('Choose when you would like to collect your order.', {
      fields: { 'pickup.date': 'Choose a pickup date and time.' },
    })
  }

  if (pickup.date.getTime() < earliest.getTime()) {
    throw badRequest(
      leadHours >= 24
        ? `We need at least ${String(Math.round(leadHours / 24))} day(s) notice. Please choose a later pickup time.`
        : `We need at least ${String(leadHours)} hours' notice. Please choose a later pickup time.`,
      { fields: { 'pickup.date': 'That is sooner than we can bake for.' } },
    )
  }

  if (pickup.date.getTime() > latest.getTime()) {
    throw badRequest('That pickup date is too far ahead for us to plan.', {
      fields: { 'pickup.date': 'Please choose a date within the next year.' },
    })
  }

  const resolved = {
    pickupDate: pickup.date.toISOString(),
    ...(settings.pickupLocation.length > 0 ? { pickupLocation: settings.pickupLocation } : {}),
  }

  if (pickup.slotId === undefined) return resolved

  let slot
  try {
    slot = await tables.getRow({
      databaseId: config.databaseId,
      tableId: config.tables.pickupSlots,
      rowId: pickup.slotId,
    })
  } catch (error) {
    if (error?.code === 404) {
      throw badRequest('That pickup time is no longer offered. Please choose another.', {
        fields: { 'pickup.slotId': 'Choose a pickup time.' },
      })
    }
    throw error
  }

  if (slot.isActive === false) {
    throw badRequest('That pickup time is no longer offered. Please choose another.', {
      fields: { 'pickup.slotId': 'Choose a pickup time.' },
    })
  }

  const capacity = Number.isInteger(slot.capacity) ? slot.capacity : 0
  const booked = Number.isInteger(slot.bookedCount) ? slot.bookedCount : 0
  if (booked >= capacity) {
    throw badRequest('That pickup time is fully booked. Please choose another.', {
      fields: { 'pickup.slotId': 'Fully booked.' },
    })
  }

  const label = windowLabel(slot)

  return {
    ...resolved,
    /*
     * The slot's own date wins over the one the browser sent. They should
     * agree; if they do not, the published slot is the thing the bakehouse
     * actually staffed.
     */
    pickupDate: typeof slot.date === 'string' ? new Date(slot.date).toISOString() : resolved.pickupDate,
    pickupSlotId: slot.$id,
    ...(label.length > 0 ? { pickupWindow: label } : {}),
    slot: { id: slot.$id, capacity },
  }
}
