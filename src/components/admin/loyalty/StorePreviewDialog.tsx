// src/components/admin/loyalty/StorePreviewDialog.tsx
import { ExternalLink, Gift, Link2, MapPin, ShoppingBag, Sparkles, Ticket, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAdminRewards } from '../../../api/loyalty'
import { ACCOUNT_REWARDS_PATH, accountSettingsPath } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { ApiReward, InviteInfo, LoyaltyRules } from '../../../types/loyalty'
import { InviteBannerCard } from '../../loyalty/InviteBannerCard'
import { InviteCodeCard } from '../../loyalty/InviteCodeCard'
import { RewardCard } from '../../loyalty/RewardCard'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminTabs } from '../ui/AdminTabs'
import { AdminNumberInput } from '../ui/AdminField'
import { Dialog } from '../ui/Dialog'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'

export type StorePreviewTab = 'rewards' | 'invite' | 'banner'

interface StorePreviewDialogProps {
  open: boolean
  onClose: () => void
  /** Rules to preview (unsaved form values are fine). */
  rules: LoyaltyRules
  /** Rewards to show; fetched when omitted. */
  rewards?: ApiReward[]
  initialTab?: StorePreviewTab
}

const SAMPLE_CODE = 'YOURCODE'
const SAMPLE_NAME = 'Sara'

/**
 * "Preview on store": the real storefront components, drawn with the store's light theme,
 * fed with the admin's current (possibly unsaved) values.
 */
export function StorePreviewDialog({ open, onClose, rules, rewards, initialTab = 'rewards' }: StorePreviewDialogProps) {
  const { t } = useTranslation()
  const [tab, setTab] = useState<StorePreviewTab>(initialTab)
  const [fetched, setFetched] = useState<ApiReward[] | null>(null)
  const [balance, setBalance] = useState('250')

  useEffect(() => {
    if (open) setTab(initialTab)
  }, [open, initialTab])

  useEffect(() => {
    if (!open || rewards || fetched) return
    getAdminRewards()
      .then((response) => setFetched(response.data ?? []))
      .catch(() => setFetched([]))
  }, [open, rewards, fetched])

  const list = (rewards ?? fetched ?? []).filter((reward) => reward.isActive)
  const sampleBalance = Math.max(0, Math.trunc(Number(balance) || 0))
  const origin = typeof window !== 'undefined' ? window.location.origin : ''

  const where: Record<StorePreviewTab, { place: string; href: string | null; icon: LucideIcon }> = {
    rewards: { place: t('admin.loyalty.preview.where.rewards'), href: ACCOUNT_REWARDS_PATH, icon: Gift },
    invite: { place: t('admin.loyalty.preview.where.invite'), href: accountSettingsPath('invite'), icon: Users },
    banner: { place: t('admin.loyalty.preview.where.banner'), href: null, icon: Link2 },
  }
  const current = where[tab]
  const PlaceIcon = current.icon

  const invite: InviteInfo = {
    code: SAMPLE_CODE,
    inviterFirstName: SAMPLE_NAME,
    discountType: rules.referralDiscountType,
    discountValue: rules.referralDiscountValue,
    minOrderAmount: rules.referralMinOrder,
  }

  const earnRules: Array<{ icon: LucideIcon; points: number; label: string }> = [
    { icon: Users, points: rules.firstOrderPoints, label: t('loyalty.earn.firstOrder') },
    { icon: Users, points: rules.repeatCustomerPoints, label: t('loyalty.earn.repeat') },
    { icon: Ticket, points: rules.selfUsePoints, label: t('loyalty.earn.self') },
    { icon: ShoppingBag, points: rules.ownPurchasePoints, label: t('loyalty.earn.purchase') },
    { icon: Gift, points: rules.signupBonusPoints, label: t('loyalty.earn.signup') },
  ].filter((rule) => rule.points > 0)

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={t('admin.loyalty.preview.title')}
      description={t('admin.loyalty.preview.subtitle')}
    >
      <div className="flex flex-col gap-4">
        <AdminTabs<StorePreviewTab>
          aria-label={t('admin.loyalty.preview.title')}
          value={tab}
          onChange={setTab}
          items={[
            { value: 'rewards', label: t('admin.loyalty.preview.tabs.rewards') },
            { value: 'invite', label: t('admin.loyalty.preview.tabs.invite') },
            { value: 'banner', label: t('admin.loyalty.preview.tabs.banner') },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-xs text-secondary-text">
            <MapPin size={13} aria-hidden />
            <span>
              {t('admin.loyalty.preview.whereLabel')}{' '}
              <span className="inline-flex items-center gap-1 font-medium text-primary-text">
                <PlaceIcon size={12} aria-hidden />
                {current.place}
              </span>
            </span>
          </p>
          {current.href ? (
            <a
              href={current.href}
              target="_blank"
              rel="noreferrer"
              className={cn('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10', focusRingClasses)}
            >
              {t('admin.loyalty.preview.openOnStore')}
              <ExternalLink size={12} aria-hidden />
            </a>
          ) : null}
        </div>

        {/* Store window */}
        <StorePreviewFrame
          path={tab === 'banner' ? `/?ref=${SAMPLE_CODE}` : (current.href ?? '')}
          className="shadow-lg"
          bodyClassName="h-[min(26rem,55vh)] p-4 sm:p-6"
        >
          {tab === 'rewards' ? (
            <div className="flex flex-col gap-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl bg-gradient-to-br from-[#7b65fb] to-[#c084fc] p-5 text-white shadow-md">
                  <p className="flex items-center gap-2 text-xs text-white/80">
                    <Sparkles size={14} aria-hidden />
                    {t('loyalty.page.available')}
                  </p>
                  <p className="mt-2 font-serif text-4xl tabular-nums">{sampleBalance}</p>
                  <p className="text-xs text-white/80">{t('loyalty.page.pointsWord', { count: sampleBalance })}</p>
                </div>
                <div className="rounded-3xl border border-border-subtle bg-card p-5 sm:col-span-2">
                  <p className="font-serif text-base text-primary-text">{t('loyalty.page.howToEarn')}</p>
                  {earnRules.length === 0 || !rules.enabled ? (
                    <p className="mt-2 text-xs text-secondary-text">{t('admin.loyalty.preview.programOff')}</p>
                  ) : (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {earnRules.map((rule) => {
                        const Icon = rule.icon
                        return (
                          <li key={rule.label} className="flex items-center gap-2 text-xs text-secondary-text">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                              <Icon size={13} aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">{rule.label}</span>
                            <span className="font-semibold text-accent tabular-nums">+{rule.points}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
              {list.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center text-sm text-secondary-text">
                  {fetched === null && !rewards ? '…' : t('loyalty.page.noRewards')}
                </p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((reward) => (
                    <li key={reward._id}>
                      <RewardCard reward={reward} balance={sampleBalance} onClaim={() => {}} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {tab === 'invite' ? (
            <InviteCodeCard
              rules={rules}
              referral={{
                code: SAMPLE_CODE,
                link: `${origin}/?ref=${SAMPLE_CODE}`,
                discountType: rules.referralDiscountType,
                discountValue: rules.referralDiscountValue,
                minOrderAmount: rules.referralMinOrder,
                stats: null,
              }}
            />
          ) : null}

          {tab === 'banner' ? (
            <div className="mx-auto flex min-h-56 max-w-md items-end">
              <InviteBannerCard invite={invite} showCta onClose={() => {}} />
            </div>
          ) : null}
        </StorePreviewFrame>

        {tab === 'rewards' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary-text/[0.04] px-3 py-2.5">
            <label htmlFor="preview-balance" className="text-xs text-secondary-text">
              {t('admin.loyalty.preview.sampleBalance')}
            </label>
            <div className="w-36">
              <AdminNumberInput
                id="preview-balance"
                min={0}
                value={balance}
                onValueChange={setBalance}
                suffix={t('admin.loyalty.units.points')}
                className="h-9"
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-secondary-text">
            {t(tab === 'invite' ? 'admin.loyalty.preview.inviteNote' : 'admin.loyalty.preview.bannerNote')}
          </p>
        )}
      </div>
    </Dialog>
  )
}
