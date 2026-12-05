// src/components/admin/loyalty/rewardTypeMeta.ts
import { BadgePercent, Banknote, Package, Truck, type LucideIcon } from 'lucide-react'
import type { RewardType } from '../../../types/loyalty'

export const REWARD_TYPES: readonly RewardType[] = ['fixed', 'percentage', 'freeShipping', 'freeProduct']

/** Label / explanation keys, icon and colours for each reward type. */
export const REWARD_TYPE_META: Record<RewardType, { labelKey: string; hintKey: string; icon: LucideIcon; badge: string }> = {
  fixed: {
    labelKey: 'admin.loyalty.rewards.types.fixed',
    hintKey: 'admin.loyalty.form.typeHints.fixed',
    icon: Banknote,
    badge: 'bg-support-success/10 text-support-success ring-support-success/20',
  },
  percentage: {
    labelKey: 'admin.loyalty.rewards.types.percentage',
    hintKey: 'admin.loyalty.form.typeHints.percentage',
    icon: BadgePercent,
    badge: 'bg-accent/12 text-accent ring-accent/25',
  },
  freeShipping: {
    labelKey: 'admin.loyalty.rewards.types.freeShipping',
    hintKey: 'admin.loyalty.form.typeHints.freeShipping',
    icon: Truck,
    badge: 'bg-support-info/12 text-support-info ring-support-info/25',
  },
  freeProduct: {
    labelKey: 'admin.loyalty.rewards.types.freeProduct',
    hintKey: 'admin.loyalty.form.typeHints.freeProduct',
    icon: Package,
    badge: 'bg-support-warning/12 text-support-warning ring-support-warning/25',
  },
}
