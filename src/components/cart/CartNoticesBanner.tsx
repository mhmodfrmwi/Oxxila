// src/components/cart/CartNoticesBanner.tsx
import { AlertTriangle, Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCart } from '../../context/CartContext'
import { cn } from '../../lib/cn'
import type { CartNotice } from '../../types/cart'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { focusRingClasses } from '../ui/interactionStyles'

/**
 * "Your bag changed" box: lines that sold out or were hidden (removed), quantities cut to what's
 * left, new prices and a coupon that stopped applying. Stays until the shopper dismisses it.
 */
export function CartNoticesBanner({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const { cartNotices, dismissCartNotices } = useCart()
  if (!cartNotices.length) return null

  const isAr = i18n.language.startsWith('ar')
  const nameOf = (notice: CartNotice) => (isAr ? notice.nameAr || notice.name : notice.name || notice.nameAr) || ''
  const serious = cartNotices.some((n) => n.type === 'removed' || n.type === 'reduced')

  const line = (notice: CartNotice) => {
    const name = nameOf(notice)
    switch (notice.type) {
      case 'removed':
        if (!name) return t('cart.notices.removedUnknown')
        return notice.reason === 'outOfStock'
          ? t('cart.notices.soldOut', { name })
          : t('cart.notices.unavailable', { name })
      case 'reduced':
        return t('cart.notices.reduced', { name, count: notice.to ?? 0, from: notice.from ?? 0 })
      case 'priceChanged':
        return t('cart.notices.priceChanged', {
          name,
          from: formatCartPrice(notice.from ?? 0, i18n.language),
          to: formatCartPrice(notice.to ?? 0, i18n.language),
        })
      case 'couponRemoved':
        return t('cart.notices.couponRemoved', { code: notice.code ?? '' })
      default:
        return ''
    }
  }

  const Icon = serious ? AlertTriangle : Info
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-sm',
        serious
          ? 'border-[#f59e0b]/45 bg-[#f59e0b]/10 text-primary-text'
          : 'border-accent/30 bg-accent/8 text-primary-text',
        className,
      )}
    >
      <Icon size={18} aria-hidden className={cn('mt-0.5 shrink-0', serious ? 'text-[#d97706]' : 'text-accent')} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t('cart.notices.title')}</p>
        <ul className="mt-1 space-y-1 text-[13px] leading-5 text-secondary-text">
          {cartNotices.map((notice) => (
            <li key={`${notice.type}:${notice.productId ?? notice.code ?? ''}`}>{line(notice)}</li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={dismissCartNotices}
        aria-label={t('cart.notices.dismiss')}
        className={cn('flex size-7 shrink-0 items-center justify-center rounded-full text-secondary-text hover:bg-input', focusRingClasses)}
      >
        <X size={15} aria-hidden />
      </button>
    </div>
  )
}
