import { env } from '@/lib/env'
import { CART_SCHEMA_VERSION, CART_STORAGE_KEY, persistedCartSchema } from './schema'
import type { PersistedCart } from './schema'
import type { CartLine, CartLineInput, CartLineOptions, CartState } from './types'

/**
 * The cart store.
 *
 * ## Why not a store library
 *
 * A cart is one small slice of state with six operations and a persistence
 * rule. That is a module with a `Set` of listeners and `useSyncExternalStore`,
 * which React provides precisely for this — it is tear-free under concurrent
 * rendering, which a naive `useEffect` + `useState` subscription is not.
 *
 * The persistence a store library would give us is also not quite what this
 * needs: `zod` is already a dependency and validates the restored cart against
 * a schema, where a library's persist middleware would happily rehydrate
 * whatever JSON it found. Validating is the more important half.
 *
 * ## Prices are display-only
 *
 * Everything in here came from localStorage, which the customer controls.
 * `subtotalCents` is what to *show*, never what to charge. Checkout re-prices
 * every line server-side. See the note on `CartLine`.
 */

/* -------------------------------------------------------------------------- */
/*  Identity                                                                  */
/* -------------------------------------------------------------------------- */

/** Trims and collapses whitespace, so " Happy  Birthday " and "Happy Birthday" are one line. */
export function normaliseMessage(message: string | undefined): string | undefined {
  if (message === undefined) return undefined
  const trimmed = message.trim().replace(/\s+/g, ' ')
  return trimmed.length > 0 ? trimmed : undefined
}

/**
 * The identity of a configured product.
 *
 * Two cakes differing in weight, flavour or message are two different things to
 * bake, so they must be two lines — merging them into a quantity would send the
 * kitchen an order it cannot fulfil. Two *identical* configurations merge, so
 * adding the same brownie twice increments rather than duplicating.
 *
 * The message is part of the key verbatim (bar whitespace): "Happy Birthday
 * Sam" and "happy birthday sam" get piped differently, so they are not the
 * same line.
 */
export function buildLineId(productId: string, options: CartLineOptions = {}): string {
  return [
    `p:${productId}`,
    `v:${options.variantId ?? '-'}`,
    `f:${options.flavourId ?? '-'}`,
    `m:${normaliseMessage(options.message) ?? '-'}`,
  ].join('|')
}

/* -------------------------------------------------------------------------- */
/*  State                                                                     */
/* -------------------------------------------------------------------------- */

const EMPTY: CartState = { lines: [] }

const MAX_QUANTITY_PER_LINE = 99

let state: CartState = EMPTY
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

/**
 * Maps a validated persisted line onto the domain type.
 *
 * zod gives back `imageFileId?: string | undefined`, which under
 * `exactOptionalPropertyTypes` is not the same as `imageFileId?: string`. The
 * conditional spreads drop absent keys entirely rather than setting them to
 * `undefined`, which is the distinction that flag exists to enforce.
 */
function toCartLine(line: PersistedCart['lines'][number]): CartLine {
  const { imageFileId, options, ...rest } = line

  return {
    ...rest,
    ...(imageFileId !== undefined ? { imageFileId } : {}),
    options: {
      ...(options.variantId !== undefined ? { variantId: options.variantId } : {}),
      ...(options.weightGrams !== undefined ? { weightGrams: options.weightGrams } : {}),
      ...(options.flavourId !== undefined ? { flavourId: options.flavourId } : {}),
      ...(options.flavourName !== undefined ? { flavourName: options.flavourName } : {}),
      ...(options.message !== undefined ? { message: options.message } : {}),
    },
  }
}

/**
 * Reads and validates the persisted cart.
 *
 * Every failure path returns an empty cart rather than throwing: private
 * browsing can make `localStorage` itself throw on access, the value may be
 * absent, may not be JSON, or may be a shape from an older release. None of
 * those should stop the site from rendering.
 */
function readPersisted(): CartState {
  if (!isBrowser()) return EMPTY

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (raw === null) return EMPTY

    const parsed = persistedCartSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) {
      if (env.isDev) {
        console.warn('Discarding a stored cart that no longer matches the schema.', parsed.error)
      }
      return EMPTY
    }

    return { lines: parsed.data.lines.map(toCartLine) }
  } catch {
    return EMPTY
  }
}

function writePersisted(next: CartState) {
  if (!isBrowser()) return

  try {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ version: CART_SCHEMA_VERSION, lines: next.lines }),
    )
  } catch {
    /*
     * Storage can be full, or blocked entirely in private mode. The cart still
     * works for this page-load; it simply will not survive a refresh. Losing
     * persistence is not worth breaking the page over.
     */
  }
}

function setState(next: CartState) {
  state = next
  writePersisted(next)
  emit()
}

/* -------------------------------------------------------------------------- */
/*  Hydration                                                                 */
/* -------------------------------------------------------------------------- */

let hydrated = false

/**
 * Loads the persisted cart, once.
 *
 * Deferred rather than run at module load so that importing this module has no
 * side effect — which keeps it safe to import from a test or a server render.
 */
export function hydrateCart() {
  if (hydrated || !isBrowser()) return
  hydrated = true

  state = readPersisted()
  emit()
}

/**
 * Keeps two tabs in agreement.
 *
 * The `storage` event fires in *other* tabs, so a cake added in one tab appears
 * in the other rather than being silently overwritten the next time either
 * writes. Returns an unsubscribe function.
 */
export function watchOtherTabs(): () => void {
  if (!isBrowser()) return () => undefined

  function handleStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== CART_STORAGE_KEY) return
    state = readPersisted()
    emit()
  }

  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener('storage', handleStorage)
  }
}

/* -------------------------------------------------------------------------- */
/*  Subscription                                                              */
/* -------------------------------------------------------------------------- */

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The current cart. A stable reference between changes, as the hook requires. */
export function getCartState(): CartState {
  return state
}

/** Server rendering has no localStorage, so it renders an empty cart. */
export function getServerCartState(): CartState {
  return EMPTY
}

/* -------------------------------------------------------------------------- */
/*  Operations                                                                */
/* -------------------------------------------------------------------------- */

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1
  return Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY_PER_LINE)
}

/**
 * Adds a configured product, merging into an existing line when the
 * configuration is identical.
 *
 * Returns the line id so a caller can highlight what it just added.
 */
export function addToCart(input: CartLineInput): string {
  const message = normaliseMessage(input.options.message)
  const options: CartLineOptions = {
    ...input.options,
    ...(message !== undefined ? { message } : {}),
  }
  if (message === undefined) delete options.message

  const id = buildLineId(input.productId, options)
  const existing = state.lines.find((line) => line.id === id)

  const lines = existing
    ? state.lines.map((line) =>
        line.id === id
          ? { ...line, quantity: clampQuantity(line.quantity + input.quantity) }
          : line,
      )
    : [
        ...state.lines,
        {
          ...input,
          options,
          id,
          quantity: clampQuantity(input.quantity),
          addedAt: new Date().toISOString(),
        },
      ]

  setState({ lines })
  return id
}

export function removeFromCart(lineId: string) {
  setState({ lines: state.lines.filter((line) => line.id !== lineId) })
}

export function setQuantity(lineId: string, quantity: number) {
  // Decrementing past one removes the line, which is what a customer pressing
  // "−" on a quantity of one means.
  if (quantity < 1) {
    removeFromCart(lineId)
    return
  }

  setState({
    lines: state.lines.map((line) =>
      line.id === lineId ? { ...line, quantity: clampQuantity(quantity) } : line,
    ),
  })
}

export function increaseQuantity(lineId: string) {
  const line = state.lines.find((item) => item.id === lineId)
  if (line) setQuantity(lineId, line.quantity + 1)
}

export function decreaseQuantity(lineId: string) {
  const line = state.lines.find((item) => item.id === lineId)
  if (line) setQuantity(lineId, line.quantity - 1)
}

export function clearCart() {
  setState(EMPTY)
}

/* -------------------------------------------------------------------------- */
/*  Derived                                                                   */
/* -------------------------------------------------------------------------- */

/** Total number of items, not lines — three brownies count as three. */
export function selectItemCount(cart: CartState): number {
  return cart.lines.reduce((total, line) => total + line.quantity, 0)
}

/** Integer cents. For display; checkout recomputes this server-side. */
export function selectSubtotalCents(cart: CartState): number {
  return cart.lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0)
}

export function selectLineTotalCents(line: CartLine): number {
  return line.unitPriceCents * line.quantity
}

/** Testing seam. Resets the module between assertions. */
export function resetCartForTests(next: CartState = EMPTY) {
  state = next
  hydrated = false
  emit()
}
