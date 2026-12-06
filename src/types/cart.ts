// src/types/cart.ts
import type { CartRewardSummary } from './loyalty'
import type { CartPromotionSummary } from './promotions'
export interface ApiCartProduct {
  _id: string
  name: string
  nameEn?: string
  nameAr?: string
  slug?: string
  images: string[]
  price: number
  priceAfterDiscount: number | null
  stock: number
  isActive: boolean
}

export interface ApiCartItem {
  _id: string
  product: ApiCartProduct
  quantity: number
  price: number
}

/** Something in the bag changed since the shopper last looked (sent once by the API). */
export interface CartNotice {
  type: 'removed' | 'reduced' | 'priceChanged' | 'couponRemoved'
  productId?: string | null
  name?: string
  nameAr?: string
  reason?: 'outOfStock' | 'unavailable'
  from?: number
  to?: number
  code?: string
}

export interface ApiCart {
  _id?: string
  items: ApiCartItem[]
  couponCode: string | null
  /** True when the applied coupon waives shipping. */
  freeShipping?: boolean
  discountType?: 'percentage' | 'fixed' | 'freeShipping' | null
  /** Percent for percentage coupons, EGP for fixed ones. */
  discountValue?: number | null
  discountAmount: number
  /** Automatic store promotion discount (buy X get Y). */
  promotionDiscount?: number
  promotion?: CartPromotionSummary
  /** Set when the applied coupon came from redeeming points (cart reward banner). */
  reward?: CartRewardSummary | null
  storeCreditBalance: number
  storeCreditApplied: number
  subtotal: number
  totalPrice: number
  notices?: CartNotice[]
}
