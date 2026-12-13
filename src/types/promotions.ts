// src/types/promotions.ts

export type PromotionType = 'buyXGetY' | 'bundleDiscount' | 'percentOff' | 'freeShipping'
export type PromotionScope = 'all' | 'products' | 'categories'
export const PROMOTION_TYPES: PromotionType[] = ['percentOff', 'bundleDiscount', 'buyXGetY', 'freeShipping']

/** Store-wide automatic promotion (GET /promotions/active and admin CRUD). */
export interface ApiPromotion {
  _id: string
  type: PromotionType
  nameEn: string
  nameAr: string
  buyQuantity: number | null
  freeQuantity: number | null
  minSubtotal: number | null
  discountPercent?: number | null
  scope?: PromotionScope
  products?: string[]
  categories?: string[]
  startDate: string
  endDate: string
  isActive?: boolean
  /** Announced in the storefront countdown bar (default true). */
  showBanner?: boolean
  createdAt?: string
}

export interface PromotionPayload {
  type: PromotionType
  nameEn: string
  nameAr: string
  buyQuantity?: number | null
  freeQuantity?: number | null
  minSubtotal?: number | null
  discountPercent?: number | null
  scope?: PromotionScope
  products?: string[]
  categories?: string[]
  startDate: string
  endDate: string
  isActive: boolean
}

/** One promotion applied to the current cart (percentOff / buyXGetY / bundleDiscount). */
export interface AppliedPromotion {
  _id: string
  type: PromotionType
  nameEn: string
  nameAr: string
  endDate: string
  discount: number
  discountPercent?: number
  scope?: PromotionScope
  buyQuantity?: number
  freeQuantity?: number
  discountedUnits?: number
  unitsToNext?: number | null
  /** percentOff below its minimum order amount: what's still missing. */
  remaining?: number
}

/** Promotion state for the current cart (cart + guest preview responses). */
export interface CartPromotionSummary {
  applied?: AppliedPromotion[]
  buyXGetY: {
    _id: string
    nameEn: string
    nameAr: string
    buyQuantity: number
    freeQuantity: number
    endDate: string
    discount: number
    freeUnits: number
    unitsToNextFree: number | null
  } | null
  freeShipping: {
    _id: string
    nameEn: string
    nameAr: string
    minSubtotal: number
    endDate: string
    qualifies: boolean
    remaining: number
  } | null
}
