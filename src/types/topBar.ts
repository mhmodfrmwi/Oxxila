// src/types/topBar.ts
import type { PromotionScope, PromotionType } from './promotions'

export type TopBarSource = 'manual' | 'promotion' | 'offer' | 'coupon' | 'signup'
export type TopBarTheme = 'violet' | 'sunset' | 'midnight' | 'mint' | 'rose'
export type TopBarAudience = 'all' | 'guests' | 'customers'
export type TopBarLinkType = 'none' | 'url' | 'product' | 'category' | 'shop'
export type TopBarStatus = 'live' | 'scheduled' | 'ended' | 'hidden' | 'sourceOff' | 'missing'

export const TOP_BAR_THEMES: TopBarTheme[] = ['violet', 'sunset', 'midnight', 'mint', 'rose']

/** What the slide's source contributes (auto text, coupon code…). */
export type TopBarSourceData =
  | {
      type: PromotionType
      nameAr: string
      nameEn: string
      buyQuantity: number | null
      freeQuantity: number | null
      discountPercent: number | null
      minSubtotal: number | null
      scope: PromotionScope
    }
  | { discountPercent: number | null; discountAmount: number | null; productNameAr: string; productNameEn: string }
  | { code: string; discountType: string; discountValue: number; minOrderAmount: number }
  | { points: number }

/** A slide as the storefront draws it (public endpoint, also used by the admin preview). */
export interface TopBarSlideView {
  _id: string
  source: TopBarSource
  titleAr: string
  titleEn: string
  subtitleAr: string
  subtitleEn: string
  ctaAr: string
  ctaEn: string
  href: string | null
  countdown: boolean
  endsAt: string | null
  theme: TopBarTheme
  audience: TopBarAudience
  data: TopBarSourceData | null
}

export interface TopBarSettings {
  enabled: boolean
  rotateSeconds: number
  dismissible: boolean
}

export interface TopBarPublic {
  settings: TopBarSettings
  slides: TopBarSlideView[]
}

/** Admin row: the view plus editing fields and status. */
export interface TopBarSlideAdmin extends TopBarSlideView {
  ref: string | null
  link: { type: TopBarLinkType; value: string }
  linkLabel: string | null
  startsAt: string | null
  isActive: boolean
  order: number
  status: TopBarStatus
}

export interface TopBarSlidePayload {
  source: TopBarSource
  ref?: string | null
  titleAr: string
  titleEn: string
  subtitleAr: string
  subtitleEn: string
  ctaAr: string
  ctaEn: string
  link: { type: TopBarLinkType; value: string }
  countdown: boolean
  endsAt: string | null
  startsAt: string | null
  theme: TopBarTheme
  audience: TopBarAudience
  isActive: boolean
}

export type TopBarLinkable = 'promotion' | 'offer' | 'coupon'

export interface TopBarLinkedRef {
  source: TopBarLinkable
  ref: string
  slideId: string
  isActive: boolean
}
