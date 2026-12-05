// src/components/account/InviteSettingsTab.tsx
import { ArrowRight, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getMyLoyalty } from '../../api/loyalty'
import { ACCOUNT_REWARDS_PATH } from '../../config/routes'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import type { MyLoyalty } from '../../types/loyalty'
import { FormMessage } from '../auth/FormMessage'
import { InviteCodeCard } from '../loyalty/InviteCodeCard'
import { focusRingClasses } from '../ui/interactionStyles'

/** Settings → "Invite & points": the personal invite code front and centre + balance. */
export function InviteSettingsTab() {
  const { t } = useTranslation()
  const [data, setData] = useState<MyLoyalty | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMyLoyalty()
      .then((response) => setData(response.data ?? null))
      .catch((err) => setError(err instanceof ApiError ? err.message : t('loyalty.page.loadFailed')))
  }, [t])

  if (error) return <FormMessage message={error} />
  if (!data) {
    return (
      <div className="space-y-4" aria-hidden>
        <div className="h-64 animate-pulse rounded-3xl bg-surface-muted" />
        <div className="h-20 animate-pulse rounded-3xl bg-surface-muted" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {data.referral && <InviteCodeCard referral={data.referral} rules={data.rules} />}

      <Link
        to={ACCOUNT_REWARDS_PATH}
        className={cn(
          'group flex items-center justify-between gap-4 rounded-3xl border border-border-subtle bg-input/40 p-5 transition-colors hover:border-button-primary/50',
          focusRingClasses,
        )}
      >
        <span className="flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7b65fb] to-[#c084fc] text-white">
            <Sparkles size={22} aria-hidden />
          </span>
          <span>
            <span className="block text-xs uppercase tracking-[0.1em] text-secondary-text">{t('loyalty.menu.yourPoints')}</span>
            <span className="font-serif text-2xl tabular-nums text-primary-text">{data.balance}</span>
            {data.pending > 0 && (
              <span className="ms-2 text-xs text-secondary-text">{t('loyalty.menu.pending', { count: data.pending })}</span>
            )}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm text-accent">
          {t('loyalty.settingsTab.seeRewards')}
          <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </span>
      </Link>
    </div>
  )
}
