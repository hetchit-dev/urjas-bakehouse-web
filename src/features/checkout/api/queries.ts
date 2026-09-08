import { useMutation, useQuery } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'

import type { CartLine } from '@/features/cart/types'

import { buildQuoteLines } from '../cartRequest'
import type { CheckoutQuote, PlaceOrderRequest, PlacedOrder, PlacedOrderView } from '../types'
import { lookupOrder, placeOrder, requestCheckoutQuote, requestPaymentSession } from './checkoutClient'

/**
 * Checkout's queries.
 *
 * ## Nothing here is cached for long
 *
 * A quote is a statement about stock and prices *right now*, and the whole
 * point of asking for one is that the basket may no longer match the shop.
 * Serving a cached quote would reintroduce exactly the staleness the endpoint
 * exists to detect, so `staleTime` is zero and there is no retry — a failed
 * quote should surface immediately rather than after three silent attempts
 * while the customer waits at a spinner.
 *
 * ## Orders are read, never written, from a query
 *
 * `useOrderView` polls while a payment settles. It is a plain read: the server
 * decides what an order's state is, and no amount of refetching from here can
 * change it.
 */

export const checkoutKeys = {
  all: ['checkout'] as const,
  /**
   * Keyed by the lines themselves, not by a cart version. Two baskets that
   * describe the same order should share a quote; changing a quantity should
   * not.
   */
  quote: (lines: unknown) => [...checkoutKeys.all, 'quote', lines] as const,
  order: (orderNumber: string) => [...checkoutKeys.all, 'order', orderNumber] as const,
}

export function useCheckoutQuote(lines: readonly CartLine[]): UseQueryResult<CheckoutQuote> {
  const request = buildQuoteLines(lines)

  return useQuery({
    queryKey: checkoutKeys.quote(request),
    queryFn: () => requestCheckoutQuote({ lines: request }),
    enabled: request.length > 0,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
}

export function usePlaceOrder(): UseMutationResult<PlacedOrder, Error, PlaceOrderRequest> {
  return useMutation({
    mutationFn: (request: PlaceOrderRequest) => placeOrder(request),
    /*
     * Never retried automatically. The endpoint is idempotent by key, which
     * makes a *deliberate* retry safe — but an automatic one fires on failures
     * that are not transport failures at all, and the right response to "your
     * basket changed" is to show the customer, not to ask again.
     */
    retry: false,
  })
}

/**
 * Reads an order back, optionally polling while a payment settles.
 *
 * `refetchInterval` is a function so polling stops the moment the answer is
 * final. Polling a settled order forever would be a page that quietly costs
 * money to leave open.
 */
export function useOrderView(
  orderNumber: string | null,
  token: string | null,
  { poll = false }: { poll?: boolean } = {},
): UseQueryResult<PlacedOrderView> {
  return useQuery({
    queryKey: checkoutKeys.order(orderNumber ?? ''),
    queryFn: () => lookupOrder(orderNumber ?? '', token ?? undefined),
    enabled: orderNumber !== null && orderNumber.length > 0,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      if (!poll) return false
      const order = query.state.data
      if (order === undefined) return 2000
      return order.paymentStatus === 'unpaid' || order.paymentStatus === 'processing' ? 2000 : false
    },
  })
}

export function usePaymentSession(): UseMutationResult<
  { orderNumber: string; checkoutUrl: string | null },
  Error,
  { orderNumber: string; token?: string }
> {
  return useMutation({
    mutationFn: ({ orderNumber, token }) => requestPaymentSession(orderNumber, token),
    retry: false,
  })
}
