// src/types/adminOrders.ts
import type { AdminAuditBlock, ApiAdminAuditBlock } from './adminAudit'

/** Order fulfillment statuses from the Order model. */
export type AdminOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'failed_attempt'
  | 'returned'
  | 'partially_returned'
  | 'delivered'
  | 'cancelled'

/**
 * Statuses accepted by PATCH /api/v1/orders/:id/status
 * (`updateOrderStatusValidator` isIn list).
 */
export const ADMIN_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'failed_attempt',
  'returned',
  'partially_returned',
  'delivered',
  'cancelled',
] as const satisfies readonly AdminOrderStatus[]

/** Payment statuses from the Order model. */
export type AdminPaymentStatus = 'pending' | 'paid' | 'refunded'

/** Status tab keys that map to Figma Orders Management filters (full contract list). */
export type AdminOrdersStatusTab =
  | 'all'
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'failed_attempt'
  | 'delivered'
  | 'partially_returned'
  | 'returned'
  | 'cancelled'

export interface AdminOrderUser {
  id: string
  name: string
  email: string | null
  phone: string | null
}

/** Normalized row for the Orders list table. */
/** A PR order: made for a partner at no charge. */
export interface AdminOrderPr {
  kind: 'campaign' | 'batch' | 'gift'
  label?: string
}

export interface AdminOrderRow {
  id: string
  orderNumber: string
  createdAt: string
  customerName: string
  customerEmail: string | null
  customerInitials: string
  totalPrice: number
  orderStatus: AdminOrderStatus
  orderStatusLabel: string
  /** `shipment.carrierName` — null when no committed carrier yet (shows Assign button). */
  carrierName: string | null
  hasCommittedCarrier: boolean
  /** `shipment.trackingNumber` / `providerStateLabel` / `tracking.trackingNumber`. */
  trackingLabel: string | null
  /** Set for orders made for a partner (PR / gift): `{ kind, label }`. */
  pr: AdminOrderPr | null
}

export interface ApiAdminOrderItem {
  product: string
  name: string
  nameAr?: string
  nameEn?: string
  image: string | null
  price: number
  quantity: number
  /** What to pack when the line is a bundle, per one bundle. */
  bundle?: Array<{ product: string; nameAr?: string; nameEn?: string; quantity: number }>
}

export interface ApiAdminOrderShippingAddress {
  countryName: string
  governorateName: string
  districtName: string
  addressLine: string
  /** Delivery phone typed at checkout (falls back to the account phone when empty). */
  phone?: string
  isOther?: boolean
}

export interface ApiAdminOrderTrackingStep {
  key: string
  label: string
  order: number
  status: 'completed' | 'active' | 'upcoming'
}

export interface ApiAdminOrderTracking {
  phase: string
  currentStep: string
  steps: ApiAdminOrderTrackingStep[]
  trackingNumber: string | null
  carrierName?: string | null
  carrierStatusLabel?: string | null
}

/** Raw list/detail item from GET /api/v1/orders (admin). */
export interface ApiAdminOrder {
  _id: string
  pr?: AdminOrderPr | null
  user?:
    | string
    | {
        _id?: string
        id?: string
        name?: string
        email?: string
        phone?: string
        avatar?: string | null
      }
    | null
  /** Placed without an account. */
  guest?: { email: string | null } | null
  /** Free-text name for B2B orders not linked to a User. */
  customerName?: string | null
  items?: ApiAdminOrderItem[]
  itemCount?: number
  shippingAddress?: ApiAdminOrderShippingAddress
  shipping?: {
    methodName?: string
    price?: number
  }
  subtotal?: number
  shippingPrice?: number
  discountAmount?: number
  couponDiscountAmount?: number | null
  promotionDiscountAmount?: number | null
  storeCreditApplied?: number
  totalPrice: number
  couponCode?: string | null
  couponSource?: 'admin' | 'referral' | 'reward' | null
  paymentMethod?: 'cod' | 'card'
  paymentProvider?: 'stripe' | 'paymob' | null
  paymentStatus: AdminPaymentStatus
  paymentStatusLabel?: string
  isPaid?: boolean
  orderStatus: AdminOrderStatus
  orderStatusLabel?: string
  createdAt: string
  updatedAt?: string
  tracking?: ApiAdminOrderTracking
  shipment?: {
    carrier?: string | null
    carrierName?: string | null
    carrierCode?: string | null
    carrierType?: 'api' | 'known' | 'internal' | null
    trackingNumber?: string | null
    externalDeliveryId?: string | null
    status?: string | null
    carrierStatusLabel?: string | null
    providerStateLabel?: string | null
    driverName?: string | null
  } | null
  audit?: ApiAdminAuditBlock | null
}

/** Normalized detail model for the Order Details drawer. */
export interface AdminOrderDetail {
  id: string
  pr: AdminOrderPr | null
  orderNumber: string
  createdAt: string
  customerId: string | null
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  customerAvatar: string | null
  customerInitials: string
  paymentMethod: 'cod' | 'card' | null
  paymentProvider: 'stripe' | 'paymob' | null
  paymentStatus: AdminPaymentStatus
  paymentStatusLabel: string
  paymentSummary: string
  orderStatus: AdminOrderStatus
  orderStatusLabel: string
  shippingMethodName: string
  items: ApiAdminOrderItem[]
  trackingSteps: ApiAdminOrderTrackingStep[]
  trackingNumber: string | null
  totalPrice: number
  subtotal: number
  shippingPrice: number
  discountAmount: number
  /** Split of discountAmount (null on orders placed before the split was stored). */
  couponDiscountAmount: number | null
  promotionDiscountAmount: number | null
  storeCreditApplied: number
  couponCode: string | null
  couponSource: 'admin' | 'referral' | 'reward' | null
  /** Full shipping address for invoice / packing slip. */
  shippingAddress: ApiAdminOrderShippingAddress | null
  /** Carrier committed on the shipment (null when unassigned). */
  carrierName: string | null
  carrierType: 'api' | 'known' | 'internal' | null
  hasAssignedCarrier: boolean
  /** `governorate / district` from shippingAddress when available. */
  zoneLabel: string | null
  /** Fetched separately via GET /users/:id — nice-to-have, not always loaded. */
  userOrdersCount?: number | null
  audit: AdminAuditBlock | null
}

/** POST /api/v1/orders/b2b line item. */
export interface AdminB2BOrderItem {
  productId: string
  quantity: number
  unitPrice?: number
}

/** POST /api/v1/orders/b2b request body. */
export interface AdminB2BOrderPayload {
  customerName: string
  /** A customer registered on the website: the order is linked to their account. */
  userId?: string
  items: AdminB2BOrderItem[]
  governorateId: string
  districtId?: string
  addressLine: string
  couponCode?: string
  freeShipping?: boolean
  paymentMethod: 'cod'
  markPaid?: boolean
}

export interface AdminOrdersListParams {
  page?: number
  limit?: number
  sort?: string
  /** Exact orderStatus filter (omitted for All). */
  orderStatus?: AdminOrderStatus
  paymentStatus?: AdminPaymentStatus
  /** Mongo `_id` when search is a valid ObjectId. */
  _id?: string
  /** ISO date strings for createdAt range (`createdAt[gte]` / `createdAt[lte]`). */
  createdAtGte?: string
  createdAtLte?: string
  /** `only` = PR orders only, `exclude` = hide them. */
  pr?: 'only' | 'exclude'
}
