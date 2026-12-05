// src/components/admin/coupons/CouponSourceBadge.tsx
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { COUPON_SOURCE_META, toCouponSource } from './couponSourceMeta'

interface CouponSourceBadgeProps {
  source: string | null | undefined
  className?: string
}

/** Pill showing which kind of coupon this is (store coupon, invite code, points reward). */
export function CouponSourceBadge({ source, className }: CouponSourceBadgeProps) {
  const { t } = useTranslation()
  const meta = COUPON_SOURCE_META[toCouponSource(source)]
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap ring-1 ring-inset',
        meta.badge,
        className,
      )}
      title={t(meta.hintKey)}
    >
      <Icon size={12} aria-hidden />
      {t(meta.labelKey)}
    </span>
  )
}
