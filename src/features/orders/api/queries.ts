import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import { useAuth } from '@/features/auth/hooks/useAuth'
import { orderRepository } from './orderRepository'
import type { Order, OrderSummary } from '../types'

export const orderKeys = {
  all: ['orders'] as const,
  mine: (userId: string) => [...orderKeys.all, 'mine', userId] as const,
  detail: (orderId: string) => [...orderKeys.all, 'detail', orderId] as const,
}

/**
 * The signed-in customer's orders.
 *
 * Keyed by user id, so signing out and in as somebody else cannot serve the
 * previous customer's cached list.
 *
 * `staleTime` is short. A catalogue changes when the bakehouse edits it; an
 * order's status changes while the customer is watching for it, and "Ready for
 * pickup" arriving five minutes late is the difference between a useful page
 * and a page nobody trusts.
 */
export function useMyOrders(limit?: number): UseQueryResult<readonly OrderSummary[], Error> {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  return useQuery({
    queryKey: [...orderKeys.mine(userId), limit ?? 'all'],
    queryFn: () => orderRepository.listMine(userId, limit),
    enabled: userId.length > 0,
    staleTime: 30 * 1000,
  })
}

/**
 * One order with its items.
 *
 * Resolves to `null` for an order that does not exist — or that belongs to
 * somebody else, which Appwrite's row permissions make indistinguishable. That
 * is a 404 page, not an error state: "we could not find that order" is the
 * truthful answer in both cases, and telling them apart would turn the URL into
 * a way to discover which order ids exist.
 */
export function useOrder(orderId: string | undefined): UseQueryResult<Order | null, Error> {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ''),
    queryFn: () => orderRepository.getById(orderId ?? ''),
    enabled: orderId !== undefined && orderId.length > 0,
    staleTime: 30 * 1000,
  })
}
