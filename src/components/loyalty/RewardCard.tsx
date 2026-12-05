// src/components/loyalty/RewardCard.tsx
import { Gift, Package, Ticket, Truck, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ApiReward, RewardType } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { useRewardLabel } from '../../hooks/useRewardLabel'
import { PRODUCT_IMAGE_PLACEHOLDER, resolveProductImageUrl } from '../../utils/productImage'
import { Button } from '../ui/Button'

const REWARD_ICON: Record<RewardType, LucideIcon> = {
  fixed: Ticket,
  percentage: Ticket,
  freeShipping: Truck,
  freeProduct: Package,
}

interface RewardCardProps {
  reward: ApiReward
  /** The customer's available points. */
  balance: number
  onClaim?: (reward: ApiReward) => void
  /** Id of the reward being claimed right now (disables every card). */
  claimingId?: string | null
}

/** One reward on the customer's Rewards page (also used by the admin "Preview on store" window). */
export function RewardCard({ reward, balance, onClaim, claimingId = null }: RewardCardProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const rewardLabel = useRewardLabel()
  const Icon = REWARD_ICON[reward.type]
  const pointsCost = Math.max(reward.pointsCost, 1)
  const missing = Math.max(0, pointsCost - balance)
  const progress = Math.min(100, (balance / pointsCost) * 100)
  const outOfStock = reward.type === 'freeProduct' && (reward.product?.stock ?? 0) <= 0
  const image = reward.type === 'freeProduct' ? reward.product?.images?.[0] : null

  return (
    <article className="flex h-full flex-col rounded-3xl border border-border-subtle bg-card p-4 transition-colors hover:border-button-primary/50">
      <div className="flex items-start gap-3">
        {image ? (
          <img src={resolveProductImageUrl(image, 160) || PRODUCT_IMAGE_PLACEHOLDER} alt="" className="size-14 shrink-0 rounded-2xl bg-input object-cover" />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <Icon size={24} aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-base text-primary-text">{isAr ? reward.nameAr : reward.nameEn}</h3>
          <p className="mt-0.5 text-xs text-secondary-text">
            {(isAr ? reward.descriptionAr : reward.descriptionEn) || rewardLabel(reward)}
          </p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-accent tabular-nums">{t('loyalty.pointsCount', { count: reward.pointsCost })}</span>
          {missing > 0 && <span className="text-secondary-text">{t('loyalty.page.missing', { count: missing })}</span>}
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border-subtle" aria-hidden>
          <div className="h-full rounded-full bg-button-primary rtl:ms-auto" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <p className="mt-2 text-[11px] text-secondary-text">
        {t('loyalty.page.validFor', { count: reward.validityDays })}
        {reward.minOrderAmount > 0 && ` · ${t('loyalty.page.minOrder', { amount: formatCartPrice(reward.minOrderAmount, locale) })}`}
      </p>
      <Button
        type="button"
        variant="primary"
        pill
        className="mt-4 w-full"
        disabled={missing > 0 || outOfStock || claimingId !== null || !onClaim}
        onClick={() => onClaim?.(reward)}
      >
        <Gift size={16} aria-hidden />
        {outOfStock
          ? t('loyalty.page.outOfStock')
          : claimingId === reward._id
            ? t('loyalty.page.claiming')
            : t('loyalty.page.claim')}
      </Button>
    </article>
  )
}
