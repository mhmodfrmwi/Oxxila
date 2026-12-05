// src/types/promotions.ts

export type PromotionType = 'buyXGetY' | 'freeShipping'

/** Store-wide automatic promotion (GET /promotions/active and admin CRUD). */
export interface ApiPromotion {
  _id: string
  type: PromotionType
  nameEn: string
  nameAr: string
  buyQuantity: number | null
  freeQuantity: number | null
  minSubtotal: number | null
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
  startDate: string
  endDate: string
  isActive: boolean
  showBanner: boolean
}

/** Promotion state for the current cart (cart + guest preview responses). */
export interface CartPromotionSummary {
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
