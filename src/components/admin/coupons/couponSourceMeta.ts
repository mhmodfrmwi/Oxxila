// src/components/admin/coupons/couponSourceMeta.ts
import { Gift, Ticket, UserPlus, type LucideIcon } from 'lucide-react'

/** Where a coupon came from: made by an admin, a customer's invite code, or a points reward. */
export type CouponSource = 'admin' | 'referral' | 'reward'

export const COUPON_SOURCES: readonly CouponSource[] = ['admin', 'referral', 'reward']

interface CouponSourceMeta {
  /** i18n key for the label. */
  labelKey: string
  /** i18n key for a one-line explanation. */
  hintKey: string
  icon: LucideIcon
  /** Badge colours (bg / text / ring). */
  badge: string
  /** Solid colour for charts and legends. */
  color: string
}

/** One source of truth for every coupon type's label, icon and colours. */
export const COUPON_SOURCE_META: Record<CouponSource, CouponSourceMeta> = {
  admin: {
    labelKey: 'admin.loyalty.sources.admin',
    hintKey: 'admin.coupons.sourceHints.admin',
    icon: Ticket,
    badge: 'bg-support-info/12 text-support-info ring-support-info/25',
    color: 'var(--support-info)',
  },
  referral: {
    labelKey: 'admin.loyalty.sources.referral',
    hintKey: 'admin.coupons.sourceHints.referral',
    icon: UserPlus,
    badge: 'bg-accent/12 text-accent ring-accent/25',
    color: 'var(--accent)',
  },
  reward: {
    labelKey: 'admin.loyalty.sources.reward',
    hintKey: 'admin.coupons.sourceHints.reward',
    icon: Gift,
    badge: 'bg-support-warning/12 text-support-warning ring-support-warning/25',
    color: 'var(--support-warning)',
  },
}

export function toCouponSource(value: unknown): CouponSource {
  return value === 'referral' || value === 'reward' ? value : 'admin'
}
