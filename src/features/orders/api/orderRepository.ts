import { Query } from 'appwrite'

import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import { toOrder, toOrderItem, toOrderSummary } from '../schemas'
import type { Order, OrderSummary } from '../types'

/**
 * How the application reads orders.
 *
 * ## There is no development-fixture implementation, on purpose
 *
 * The catalogue has one, because a shop with no products cannot be designed.
 * Orders are different: an invented order is a record of a purchase that never
 * happened, and the one place a customer must be able to trust completely is
 * the list of things they have bought. A fixture here — even a clearly labelled
 * one — would be a screen that says "you ordered this" when they did not.
 *
 * So these queries always go to Appwrite. Today they return nothing, because
 * nobody has ordered anything yet: the only writer is the `create-order`
 * Function (IMPLEMENTATION_PLAN §12), which is built but has no checkout
 * screens in front of it. The empty state a customer sees is therefore
 * **true** — they have no orders — rather than a placeholder.
 *
 * ## Permissions do the filtering
 *
 * `orders` has row security on and no table-level read for customers. Each row
 * carries read permission for its own owner, written at creation. So a customer
 * querying this table sees their own orders and nothing else, enforced by
 * Appwrite rather than by the `userId` filter below — the filter narrows an
 * already-safe result, it does not create the safety.
 */
export interface OrderRepository {
  /** The signed-in customer's orders, most recent first. */
  listMine(userId: string, limit?: number): Promise<readonly OrderSummary[]>
  /** One order with its items, or `null` when there is no such order. */
  getById(orderId: string): Promise<Order | null>
}

export const appwriteOrderRepository: OrderRepository = {
  async listMine(userId, limit) {
    const rows = await listAllRows(
      appwriteConfig.tables.orders,
      [Query.equal('userId', userId), Query.orderDesc('$createdAt')],
      // The cap goes through the option, not a Query.limit: listAllRows adds
      // its own page-size limit, and two limit clauses in one request is
      // unspecified behaviour.
      limit === undefined ? {} : { max: limit },
    )

    return rows.map(toOrderSummary)
  },

  async getById(orderId) {
    /*
     * Listed rather than fetched by id. `getRow` on a row the customer may not
     * read answers 404, which is right, but listing keeps one code path for
     * "no such order" and "not yours" — and those two should be
     * indistinguishable from outside anyway, or the URL becomes a way to
     * discover which order ids exist.
     */
    const rows = await listAllRows(
      appwriteConfig.tables.orders,
      [Query.equal('$id', orderId)],
      { max: 1 },
    )

    const row = rows[0]
    if (row === undefined) return null

    /*
     * Ordered explicitly. A list with no order clause comes back in whatever
     * order the database finds convenient, which is not promised to be stable —
     * a receipt whose lines reshuffle between two loads reads as a different
     * order. `lineNumber` is written when the order is created.
     */
    const itemRows = await listAllRows(appwriteConfig.tables.orderItems, [
      Query.equal('orderId', orderId),
      Query.orderAsc('lineNumber'),
    ])

    return toOrder(row, itemRows.map(toOrderItem))
  },
}

/**
 * The repository the application uses.
 *
 * A single implementation, unlike the catalogue's two. See the note above.
 */
export const orderRepository: OrderRepository = appwriteOrderRepository
