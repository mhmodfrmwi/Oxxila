// src/api/orders.ts
import { apiRequest } from '../lib/api'
import { earlyAnswerOr } from '../lib/earlyAnswers'
import { getGuestKey } from '../lib/guestAccess'
import { withZoneNames } from '../utils/zoneName'
import type { ApiOrder } from '../types/order'

/** Inline address fields — mutually exclusive with `addressId` on the backend. */
export interface InlineCheckoutAddressPayload {
  governorateId: string
  districtId?: string | 'other'
  addressLine: string
  /** Delivery contact for this order (independent of the account phone). */
  phone?: string
  saveAddress?: boolean
  label?: string
  setAsDefault?: boolean
}

/** Prefer saved address id when selecting from the address book. */
export interface SavedCheckoutAddressPayload {
  addressId: string
}

/** Shopper language at checkout — the order emails use it. */
export type CheckoutLocale = 'ar' | 'en'

export type CheckoutAddressPayload =
  | SavedCheckoutAddressPayload
  | InlineCheckoutAddressPayload

export interface CreateCodOrderPayload extends InlineCheckoutAddressPayload {
  paymentMethod: 'cod'
  addressId?: never
  locale?: CheckoutLocale
  /** Who a partner's link brought, if any (lib/invite.ts). */
  ref?: { visitor: string }
  /** Browser ids for the server's purchase event (lib/tracking.ts). */
  ad?: { fbp?: string; fbc?: string }
}

export interface CreateCodOrderWithAddressIdPayload {
  paymentMethod: 'cod'
  addressId: string
  locale?: CheckoutLocale
  /** Who a partner's link brought, if any (lib/invite.ts). */
  ref?: { visitor: string }
  /** Browser ids for the server's purchase event (lib/tracking.ts). */
  ad?: { fbp?: string; fbc?: string }
}

export interface CreatePaymentSessionPayload extends InlineCheckoutAddressPayload {
  provider: 'stripe' | 'paymob'
  addressId?: never
  locale?: CheckoutLocale
  /** Who a partner's link brought, if any (lib/invite.ts). */
  ref?: { visitor: string }
  /** Browser ids for the server's purchase event (lib/tracking.ts). */
  ad?: { fbp?: string; fbc?: string }
}

export interface CreatePaymentSessionWithAddressIdPayload {
  provider: 'stripe' | 'paymob'
  addressId: string
  locale?: CheckoutLocale
  /** Who a partner's link brought, if any (lib/invite.ts). */
  ref?: { visitor: string }
  /** Browser ids for the server's purchase event (lib/tracking.ts). */
  ad?: { fbp?: string; fbc?: string }
}

export interface PaymentSessionResponse {
  paymentSessionId: string
  provider: 'stripe' | 'paymob'
  totalPrice: number
  expiresAt: string
  /** Stripe Checkout or Paymob Unified Checkout URL */
  url: string
}

/** Checkout without an account: the bag travels with the order. */
export interface GuestCheckoutPayload {
  items: Array<{ productId: string; quantity: number }>
  couponCode?: string
  name: string
  phone: string
  email?: string
  governorateId: string
  districtId?: string | 'other'
  addressLine: string
  locale?: CheckoutLocale
  ref?: { visitor: string }
  /** Browser ids for the server's purchase event (lib/tracking.ts). */
  ad?: { fbp?: string; fbc?: string }
}

export function createGuestOrder(payload: GuestCheckoutPayload) {
  return apiRequest<{ orderId: string; key: string }>('/orders/guest', { method: 'POST', body: payload })
}

/** An order placed without an account, by the number shown on it and its phone. */
export function findGuestOrder(number: string, phone: string) {
  return apiRequest<{ orderId: string; key: string }>('/orders/guest/find', { method: 'POST', body: { number, phone } })
}

export function createGuestPaymentSession(payload: GuestCheckoutPayload & { provider: 'stripe' | 'paymob' }) {
  return apiRequest<PaymentSessionResponse & { key: string }>('/orders/guest/payment-session', { method: 'POST', body: payload })
}

export function createCodOrder(
  payload: CreateCodOrderPayload | CreateCodOrderWithAddressIdPayload,
) {
  return apiRequest<ApiOrder>('/orders', {
    method: 'POST',
    auth: true,
    body: payload,
  })
}

export function createPaymentSession(
  payload: CreatePaymentSessionPayload | CreatePaymentSessionWithAddressIdPayload,
) {
  return apiRequest<PaymentSessionResponse>('/orders/payment-session', {
    method: 'POST',
    auth: true,
    body: payload,
  })
}

export function getPaymentSessionStatus(sessionId: string) {
  const key = getGuestKey('payment', sessionId)
  return apiRequest<{
    _id: string
    status: string
    provider: string
    totalPrice: number
    order?: ApiOrder | string
    /** Set when the payment was given back, e.g. 'out_of_stock'. */
    refundReason?: string | null
    /** Guests: opens the finished order. */
    orderKey?: string | null
  }>(
    key ? `/orders/guest/payment-session/${sessionId}?key=${key}` : `/orders/payment-session/${sessionId}`,
    { auth: !key },
  )
}

export type PaymentGatewayCode = 'stripe' | 'paymob' | 'cod'

export interface EnabledPaymentGateway {
  code: PaymentGatewayCode
  name: string
}

/** GET /api/v1/payments/gateways/enabled — enabled gateways for checkout. */
export function getEnabledPaymentGateways(options?: { signal?: AbortSignal }) {
  const path = '/payments/gateways/enabled'
  return earlyAnswerOr(path, () => apiRequest<EnabledPaymentGateway[]>(path, { method: 'GET', signal: options?.signal }))
}

/** Server-side status buckets for the account orders page. */
export type MyOrdersGroup = 'active' | 'delivered' | 'cancelled' | 'returns'

export interface GetMyOrdersParams {
  page?: number
  limit?: number
  sort?: string
  group?: MyOrdersGroup
}

export function getMyOrders(
  params: GetMyOrdersParams = {},
  options?: { signal?: AbortSignal },
) {
  const search = new URLSearchParams()
  if (params.page) search.set('page', String(params.page))
  if (params.limit) search.set('limit', String(params.limit))
  if (params.sort) search.set('sort', params.sort)
  if (params.group) search.set('group', params.group)
  const query = search.toString()
  return apiRequest<ApiOrder[]>(`/orders/my-orders${query ? `?${query}` : ''}`, {
    method: 'GET',
    auth: true,
    signal: options?.signal,
  })
}

export function getMyOrder(orderId: string, options?: { signal?: AbortSignal }) {
  const key = getGuestKey('order', orderId)
  return withZoneNames(
    apiRequest<ApiOrder>(key ? `/orders/guest/${orderId}?key=${key}` : `/orders/my-orders/${orderId}`, {
      auth: !key,
      signal: options?.signal,
    }),
  )
}

export function cancelMyOrder(orderId: string, reason?: string) {
  const key = getGuestKey('order', orderId)
  return apiRequest<ApiOrder>(key ? `/orders/guest/${orderId}/cancel?key=${key}` : `/orders/${orderId}/cancel`, {
    method: 'PATCH',
    auth: !key,
    body: reason ? { reason } : {},
  })
}
