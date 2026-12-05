// src/components/loyalty/RewardsPageContent.tsx
import { Clock3, Gift, HelpCircle, ShoppingBag, Sparkles, Ticket, Users, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getMyLoyalty, markRewardsTourSeen } from '../../api/loyalty'
import { ApiError } from '../../lib/api'
import { REPLAY_TOUR_EVENT } from '../../lib/rewardsTour'
import { cn } from '../../lib/cn'
import { useClaimReward } from '../../hooks/useClaimReward'
import type { ApiReward, MyLoyalty, MyRewardCoupon, PointsKind } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { FormMessage } from '../auth/FormMessage'
import { ProductFormDialog } from '../product/ProductFormDialog'
import { Button } from '../ui/Button'
import { Heading } from '../ui/Heading'
import { focusRingClasses } from '../ui/interactionStyles'
import { InviteCodeCard } from './InviteCodeCard'
import { RewardCard } from './RewardCard'

function productName(product: { name: string; nameEn?: string; nameAr?: string } | null | undefined, isAr: boolean) {
  if (!product) return ''
  return (isAr ? product.nameAr : product.nameEn) || product.name
}

export function RewardsPageContent() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const [data, setData] = useState<MyLoyalty | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmReward, setConfirmReward] = useState<ApiReward | null>(null)

  const load = useCallback(async () => {
    try {
      const response = await getMyLoyalty()
      setData(response.data ?? null)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('loyalty.page.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  const { claim, claimingId, applyToBag, applyingCode } = useClaimReward(() => void load())

  const rewardLabel = (reward: Pick<ApiReward, 'type' | 'value'> & { product?: ApiReward['product'] }) => {
    switch (reward.type) {
      case 'fixed':
        return t('loyalty.rewardRule.fixed', { amount: formatCartPrice(reward.value, locale) })
      case 'percentage':
        return t('loyalty.rewardRule.percentage', { value: reward.value })
      case 'freeShipping':
        return t('loyalty.rewardRule.freeShipping')
      default:
        return t('loyalty.rewardRule.freeProduct', { product: productName(reward.product, isAr) })
    }
  }

  const couponLabel = (coupon: MyRewardCoupon) =>
    coupon.reward
      ? isAr
        ? coupon.reward.nameAr
        : coupon.reward.nameEn
      : rewardLabel({ type: coupon.discountType, value: coupon.discountValue, product: coupon.freeProduct ?? null })

  if (loading) {
    return (
      <div className="space-y-4" aria-hidden>
        <div className="h-28 animate-pulse rounded-3xl bg-surface-muted" />
        <div className="h-56 animate-pulse rounded-3xl bg-surface-muted" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-44 animate-pulse rounded-3xl bg-surface-muted" />
          <div className="h-44 animate-pulse rounded-3xl bg-surface-muted" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-4" role="alert">
        <FormMessage message={error ?? t('loyalty.page.loadFailed')} />
        <Button type="button" variant="outline" onClick={() => void load()}>
          {t('profile.retry')}
        </Button>
      </div>
    )
  }

  const rules = data.rules
  const earnRules: Array<{ icon: LucideIcon; points: number; label: string }> = [
    { icon: Users, points: rules.firstOrderPoints, label: t('loyalty.earn.firstOrder') },
    { icon: Users, points: rules.repeatCustomerPoints, label: t('loyalty.earn.repeat') },
    { icon: Ticket, points: rules.selfUsePoints, label: t('loyalty.earn.self') },
    { icon: ShoppingBag, points: rules.ownPurchasePoints, label: t('loyalty.earn.purchase') },
    { icon: Gift, points: rules.signupBonusPoints, label: t('loyalty.earn.signup') },
  ].filter((rule) => rule.points > 0)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading variant="page">{t('loyalty.page.title')}</Heading>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">{t('loyalty.page.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void markRewardsTourSeen(true)
            window.dispatchEvent(new Event(REPLAY_TOUR_EVENT))
          }}
          className={cn('inline-flex items-center gap-1.5 rounded-full text-sm text-accent hover:underline', focusRingClasses)}
        >
          <HelpCircle size={15} aria-hidden />
          {t('loyalty.page.replayTour')}
        </button>
      </header>

      {/* Balance */}
      <section data-tour="points-balance" className="grid gap-3 sm:grid-cols-3" aria-label={t('loyalty.page.balanceAria')}>
        <div className="rounded-3xl bg-gradient-to-br from-[#7b65fb] to-[#c084fc] p-5 text-white shadow-md sm:col-span-1">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] text-white/80">
            <Sparkles size={14} aria-hidden />
            {t('loyalty.page.available')}
          </p>
          <p className="mt-2 font-serif text-4xl tabular-nums">{data.balance}</p>
          <p className="text-xs text-white/80">{t('loyalty.page.pointsWord', { count: data.balance })}</p>
        </div>
        <div className="rounded-3xl border border-border-subtle bg-input/40 p-5">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] text-secondary-text">
            <Clock3 size={14} aria-hidden />
            {t('loyalty.page.pending')}
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums text-primary-text">{data.pending}</p>
          <p className="text-xs text-secondary-text">{t('loyalty.page.pendingHint')}</p>
        </div>
        <div className="rounded-3xl border border-border-subtle bg-input/40 p-5">
          <p className="text-xs uppercase tracking-[0.1em] text-secondary-text">{t('loyalty.page.lifetime')}</p>
          <p className="mt-2 font-serif text-3xl tabular-nums text-primary-text">{data.lifetime}</p>
          <p className="text-xs text-secondary-text">{t('loyalty.page.lifetimeHint')}</p>
        </div>
      </section>

      {data.referral && <InviteCodeCard referral={data.referral} rules={rules} />}

      {/* Available rewards */}
      <section data-tour="rewards-grid" aria-labelledby="rewards-available-title">
        <h2 id="rewards-available-title" className="mb-4 font-display text-xl text-primary-text">
          {t('loyalty.page.availableRewards')}
        </h2>
        {data.rewards.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center text-sm text-secondary-text">
            {t('loyalty.page.noRewards')}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.rewards.map((reward) => (
              <li key={reward._id}>
                <RewardCard reward={reward} balance={data.balance} claimingId={claimingId} onClaim={setConfirmReward} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* My claimed rewards */}
      {data.myRewards.length > 0 && (
        <section aria-labelledby="rewards-mine-title">
          <h2 id="rewards-mine-title" className="mb-4 font-display text-xl text-primary-text">
            {t('loyalty.page.myRewards')}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.myRewards.map((coupon) => (
              <li key={coupon._id} className="flex items-center gap-3 rounded-3xl border border-dashed border-accent/50 bg-accent/5 p-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                  <Gift size={20} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-sm text-primary-text">{couponLabel(coupon)}</p>
                  <p className="text-xs text-secondary-text">
                    <span dir="ltr" className="font-mono">{coupon.code}</span>
                    {coupon.expiresAt && ` · ${t('loyalty.page.expires', { date: new Date(coupon.expiresAt).toLocaleDateString(locale, { dateStyle: 'medium' }) })}`}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  pill
                  className="shrink-0"
                  disabled={applyingCode === coupon.code}
                  onClick={() => void applyToBag(coupon.code)}
                >
                  {t('loyalty.page.applyToBag')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* How to earn */}
      <section aria-labelledby="rewards-earn-title">
        <h2 id="rewards-earn-title" className="mb-4 font-display text-xl text-primary-text">
          {t('loyalty.page.howToEarn')}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {earnRules.map((rule) => {
            const Icon = rule.icon
            return (
              <li key={rule.label} className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-input/30 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-sm text-primary-text">{rule.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-accent">+{rule.points}</span>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-xs text-secondary-text">{t('loyalty.page.deliveryNote')}</p>
      </section>

      {/* History */}
      <section aria-labelledby="rewards-history-title">
        <h2 id="rewards-history-title" className="mb-4 font-display text-xl text-primary-text">
          {t('loyalty.page.history')}
        </h2>
        {data.history.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border-subtle px-6 py-8 text-center text-sm text-secondary-text">
            {t('loyalty.page.noHistory')}
          </p>
        ) : (
          <ul className="divide-y divide-border-subtle rounded-3xl border border-border-subtle bg-card">
            {data.history.map((row) => (
              <li key={row._id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-primary-text">
                    {t(`loyalty.kinds.${row.kind as PointsKind}`)}
                    {row.kind === 'redeem' && row.reward ? ` · ${isAr ? row.reward.nameAr : row.reward.nameEn}` : ''}
                  </p>
                  <p className="text-xs text-secondary-text">
                    {new Date(row.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })}
                    {row.status === 'pending' && ` · ${t('loyalty.page.statusPending')}`}
                    {row.status === 'reversed' && ` · ${t('loyalty.page.statusReversed')}`}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 font-semibold tabular-nums',
                    row.status === 'reversed'
                      ? 'text-secondary-text line-through'
                      : row.points < 0
                        ? 'text-support-error'
                        : row.status === 'pending'
                          ? 'text-secondary-text'
                          : 'text-support-success',
                  )}
                >
                  {row.points > 0 ? '+' : ''}
                  {row.points}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProductFormDialog
        open={confirmReward !== null}
        title={t('loyalty.claim.confirmTitle')}
        description={
          confirmReward
            ? t('loyalty.claim.confirmBody', {
                reward: isAr ? confirmReward.nameAr : confirmReward.nameEn,
                points: confirmReward.pointsCost,
                after: data.balance - confirmReward.pointsCost,
              })
            : undefined
        }
        onClose={() => setConfirmReward(null)}
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setConfirmReward(null)}>
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              const reward = confirmReward
              setConfirmReward(null)
              if (reward) void claim(reward._id)
            }}
          >
            <Gift size={16} aria-hidden />
            {t('loyalty.claim.confirm')}
          </Button>
        </div>
      </ProductFormDialog>
    </div>
  )
}
