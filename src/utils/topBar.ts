// src/utils/topBar.ts
//
// Shared by the storefront top bar and the admin preview: which slides a shopper sees and the
// text each slide shows (an empty field on a linked slide falls back to text built from its source).
import type { TFunction } from 'i18next'
import type { TopBarSlideView, TopBarTheme } from '../types/topBar'
import type { PromotionType } from '../types/promotions'
import { formatCartPrice } from './formatProductPrice'

/** Gradients picked for ≥ 4.5:1 with white text; `ink` colours the white CTA pill's label. */
export const TOP_BAR_THEME_STYLES: Record<TopBarTheme, { bg: string; ink: string; chip: string }> = {
  violet: { bg: 'linear-gradient(90deg,#4527d6 0%,#6b4cff 50%,#4527d6 100%)', ink: '#4527d6', chip: 'rgba(255,255,255,.16)' },
  sunset: { bg: 'linear-gradient(90deg,#b4360b 0%,#d6470f 50%,#b0123b 100%)', ink: '#b4360b', chip: 'rgba(255,255,255,.18)' },
  midnight: { bg: 'linear-gradient(90deg,#0e0f26 0%,#25275a 50%,#0e0f26 100%)', ink: '#1c1d45', chip: 'rgba(255,214,102,.16)' },
  mint: { bg: 'linear-gradient(90deg,#055a43 0%,#0a7658 50%,#055a43 100%)', ink: '#055a43', chip: 'rgba(255,255,255,.16)' },
  rose: { bg: 'linear-gradient(90deg,#97103a 0%,#c21b58 50%,#97103a 100%)', ink: '#97103a', chip: 'rgba(255,255,255,.16)' },
}


/** Audience + "not on the sign-in pages for the signup gift" + countdowns that already ran out. */
export function visibleTopBarSlides(
  slides: TopBarSlideView[],
  { isAuthenticated, pathname = '/', now = Date.now() }: { isAuthenticated: boolean; pathname?: string; now?: number },
) {
  const onAuthPage = pathname.startsWith('/register') || pathname.startsWith('/login')
  return slides.filter((s) => {
    if (s.audience === 'guests' && isAuthenticated) return false
    if (s.audience === 'customers' && !isAuthenticated) return false
    if (s.source === 'signup' && (isAuthenticated || onAuthPage)) return false
    if (s.endsAt && new Date(s.endsAt).getTime() <= now) return false
    return true
  })
}

export interface TopBarText {
  title: string
  subtitle: string
  cta: string
  code: string | null
  icon: 'manual' | 'signup' | 'offer' | 'coupon' | PromotionType
}

/** Text for one slide in the shopper's language. */
export function topBarText(slide: TopBarSlideView, t: TFunction, language: string): TopBarText {
  const isAr = language.startsWith('ar')
  const pick = (ar: string, en: string) => ((isAr ? ar || en : en || ar) ?? '').trim()
  const own = {
    title: pick(slide.titleAr, slide.titleEn),
    subtitle: pick(slide.subtitleAr, slide.subtitleEn),
    cta: pick(slide.ctaAr, slide.ctaEn),
  }
  const money = (v: number) => formatCartPrice(v, language)
  const shop = t('topBar.ctaShop')
  const d = slide.data as Record<string, unknown> | null

  if (slide.source === 'promotion' && d) {
    const type = d.type as PromotionType
    const rule =
      type === 'buyXGetY'
        ? t('promotions.rule.buyXGetY', { buy: d.buyQuantity, free: d.freeQuantity })
        : type === 'bundleDiscount'
          ? t('promotions.rule.bundleDiscount', { count: Number(d.freeQuantity) || 1, buy: d.buyQuantity, get: d.freeQuantity, percent: d.discountPercent })
          : type === 'percentOff'
            ? d.minSubtotal
              ? t('promotions.rule.percentOffMin', { percent: d.discountPercent, amount: money(Number(d.minSubtotal)) })
              : t('promotions.rule.percentOff', { percent: d.discountPercent })
            : t('promotions.rule.freeShipping', { amount: money(Number(d.minSubtotal) || 0) })
    const title = own.title || pick(String(d.nameAr ?? ''), String(d.nameEn ?? '')) || rule
    return {
      title,
      // The rule as a second line, unless the title already says it.
      subtitle: own.subtitle || (title.includes(rule) ? '' : rule),
      cta: own.cta || shop,
      code: null,
      icon: type,
    }
  }
  if (slide.source === 'offer' && d) {
    const product = pick(String(d.productNameAr ?? ''), String(d.productNameEn ?? ''))
    const value = d.discountPercent != null ? `${d.discountPercent}%` : money(Number(d.discountAmount) || 0)
    return {
      title: own.title || t('topBar.offerTitle', { value, product }),
      subtitle: own.subtitle,
      cta: own.cta || t('topBar.ctaOffer'),
      code: null,
      icon: 'offer',
    }
  }
  if (slide.source === 'coupon' && d) {
    const type = String(d.discountType)
    const title =
      type === 'freeShipping'
        ? t('topBar.couponFreeShipping')
        : t('topBar.couponTitle', { value: type === 'percentage' ? `${d.discountValue}%` : money(Number(d.discountValue) || 0) })
    const min = Number(d.minOrderAmount) || 0
    return {
      title: own.title || title,
      subtitle: own.subtitle || (min > 0 ? t('topBar.couponMin', { amount: money(min) }) : ''),
      cta: own.cta || shop,
      code: String(d.code ?? '') || null,
      icon: 'coupon',
    }
  }
  if (slide.source === 'signup') {
    const points = Number(d?.points) || 0
    return {
      title: own.title || t('promotions.signupTitle', { count: points }),
      subtitle: own.subtitle || t('promotions.signupBody'),
      cta: own.cta || t('promotions.signupCta'),
      code: null,
      icon: 'signup',
    }
  }
  return { ...own, code: null, icon: 'manual' }
}
