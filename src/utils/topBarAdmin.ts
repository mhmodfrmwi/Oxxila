// src/utils/topBarAdmin.ts
//
// Admin top-bar editor helpers: the slide form, its payload, and a "draft view" so unsaved edits
// render in the preview exactly as the storefront would draw them.
import type { ApiAdminCoupon } from '../types/adminCoupons'
import type { ApiAdminOffer } from '../types/adminOffers'
import type { ApiPromotion } from '../types/promotions'
import type {
  TopBarAudience,
  TopBarLinkType,
  TopBarSlideAdmin,
  TopBarSlidePayload,
  TopBarSlideView,
  TopBarSource,
  TopBarTheme,
} from '../types/topBar'

export interface SlideForm {
  source: TopBarSource
  ref: string
  titleAr: string
  titleEn: string
  subtitleAr: string
  subtitleEn: string
  ctaAr: string
  ctaEn: string
  linkType: TopBarLinkType
  linkValue: string
  countdown: boolean
  endsAt: string
  startsAt: string
  theme: TopBarTheme
  audience: TopBarAudience
  isActive: boolean
}

/** ISO → <input type="datetime-local"> value in the admin's local time. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function emptySlideForm(source: TopBarSource): SlideForm {
  return {
    source,
    ref: '',
    titleAr: '',
    titleEn: '',
    subtitleAr: '',
    subtitleEn: '',
    ctaAr: '',
    ctaEn: '',
    linkType: source === 'manual' ? 'shop' : 'none',
    linkValue: '',
    countdown: source !== 'signup',
    endsAt: '',
    startsAt: '',
    theme: 'violet',
    audience: source === 'signup' ? 'guests' : 'all',
    isActive: true,
  }
}

export function formFromSlide(slide: TopBarSlideAdmin): SlideForm {
  return {
    source: slide.source,
    ref: slide.ref ?? '',
    titleAr: slide.titleAr,
    titleEn: slide.titleEn,
    subtitleAr: slide.subtitleAr,
    subtitleEn: slide.subtitleEn,
    ctaAr: slide.ctaAr,
    ctaEn: slide.ctaEn,
    linkType: slide.link?.type ?? 'none',
    linkValue: slide.link?.value ?? '',
    countdown: slide.countdown,
    endsAt: slide.source === 'manual' ? toLocalInput(slide.endsAt) : '',
    startsAt: toLocalInput(slide.startsAt),
    theme: 'violet',
    audience: slide.audience,
    isActive: slide.isActive,
  }
}

export function toSlidePayload(form: SlideForm): TopBarSlidePayload {
  const linked = form.source === 'promotion' || form.source === 'offer' || form.source === 'coupon'
  return {
    source: form.source,
    ref: linked ? form.ref || null : null,
    titleAr: form.titleAr.trim(),
    titleEn: form.titleEn.trim(),
    subtitleAr: form.subtitleAr.trim(),
    subtitleEn: form.subtitleEn.trim(),
    ctaAr: form.ctaAr.trim(),
    ctaEn: form.ctaEn.trim(),
    link: { type: form.linkType, value: form.linkType === 'url' || form.linkType === 'product' || form.linkType === 'category' ? form.linkValue.trim() : '' },
    countdown: form.countdown,
    endsAt: form.source === 'manual' && form.endsAt ? new Date(form.endsAt).toISOString() : null,
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
    theme: form.theme,
    audience: form.audience,
    isActive: form.isActive,
  }
}

export interface DraftSources {
  promotions: ApiPromotion[]
  offers: ApiAdminOffer[]
  coupons: ApiAdminCoupon[]
  signupPoints: number
}

const DEFAULT_HREF: Record<TopBarSource, string | null> = {
  manual: null,
  promotion: '/shop',
  offer: '/shop',
  coupon: '/shop',
  signup: '/register',
}

/** The form as the storefront would draw it (source details taken from the admin lists). */
export function draftView(form: SlideForm, sources: DraftSources, id = 'draft'): TopBarSlideView {
  let data: TopBarSlideView['data'] = null
  let endsAt: string | null = form.source === 'manual' && form.endsAt ? new Date(form.endsAt).toISOString() : null

  if (form.source === 'promotion') {
    const p = sources.promotions.find((x) => x._id === form.ref)
    if (p) {
      data = {
        type: p.type,
        nameAr: p.nameAr,
        nameEn: p.nameEn,
        buyQuantity: p.buyQuantity,
        freeQuantity: p.freeQuantity,
        discountPercent: p.discountPercent ?? null,
        minSubtotal: p.minSubtotal,
        scope: p.scope ?? 'all',
      }
      endsAt = p.endDate
    }
  } else if (form.source === 'offer') {
    const o = sources.offers.find((x) => x._id === form.ref)
    if (o) {
      const product = typeof o.product === 'object' ? o.product : null
      data = {
        discountPercent: o.discountPercent ?? null,
        discountAmount: o.discountAmount ?? null,
        productNameAr: product?.name ?? '',
        productNameEn: product?.name ?? '',
      }
      endsAt = o.endDate
    }
  } else if (form.source === 'coupon') {
    const c = sources.coupons.find((x) => x._id === form.ref)
    if (c) {
      data = { code: c.code, discountType: c.discountType, discountValue: c.discountValue, minOrderAmount: c.minOrderAmount ?? 0 }
      endsAt = c.expiresAt ?? null
    }
  } else if (form.source === 'signup') {
    data = { points: sources.signupPoints }
  }

  const href =
    form.linkType === 'url'
      ? form.linkValue || null
      : form.linkType === 'shop' || form.linkType === 'product' || form.linkType === 'category'
        ? '/shop'
        : DEFAULT_HREF[form.source]

  return {
    _id: id,
    source: form.source,
    titleAr: form.titleAr,
    titleEn: form.titleEn,
    subtitleAr: form.subtitleAr,
    subtitleEn: form.subtitleEn,
    ctaAr: form.ctaAr,
    ctaEn: form.ctaEn,
    href,
    countdown: form.countdown,
    endsAt,
    theme: form.theme,
    audience: form.audience,
    data,
  }
}
