// src/components/admin/loyalty/RewardTypeBadge.tsx
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import type { RewardType } from '../../../types/loyalty'
import { REWARD_TYPE_META } from './rewardTypeMeta'

/** Pill with an icon for a reward's type (money off, % off, free shipping, free product). */
export function RewardTypeBadge({ type, className }: { type: RewardType | null | undefined; className?: string }) {
  const { t } = useTranslation()
  if (!type || !REWARD_TYPE_META[type]) return <span className="text-xs text-secondary-text">—</span>
  const meta = REWARD_TYPE_META[type]
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap ring-1 ring-inset',
        meta.badge,
        className,
      )}
    >
      <Icon size={12} aria-hidden />
      {t(meta.labelKey)}
    </span>
  )
}
