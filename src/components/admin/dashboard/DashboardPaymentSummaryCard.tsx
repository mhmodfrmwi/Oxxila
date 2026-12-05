// src/components/admin/dashboard/DashboardPaymentSummaryCard.tsx
import { Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DashboardPaymentSummary } from '../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatDashboardNumber,
  formatDashboardPercent,
} from '../../../utils/adminDashboardFormat'
import { AdminButton } from '../ui/AdminButton'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { DashboardCardHeader } from './DashboardCardHeader'

interface DashboardPaymentSummaryCardProps {
  summary: DashboardPaymentSummary | null
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  periodDays: number
}

const RING = 64
const RING_STROKE = 7
const RING_R = (RING - RING_STROKE) / 2
const RING_C = 2 * Math.PI * RING_R

function RateRing({ value, label, text }: { value: number; label: string; text: string }) {
  const clamped = Math.min(Math.max(value, 0), 100)
  const dash = (clamped / 100) * RING_C
  return (
    <div className="relative size-[4.5rem] shrink-0" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${RING} ${RING}`} className="size-full -rotate-90" aria-hidden>
        <circle cx={RING / 2} cy={RING / 2} r={RING_R} fill="none" stroke="color-mix(in srgb, var(--primary-text) 10%, transparent)" strokeWidth={RING_STROKE} />
        <circle
          cx={RING / 2}
          cy={RING / 2}
          r={RING_R}
          fill="none"
          stroke="var(--support-success)"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${RING_C - dash}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-primary-text">
        {text}
      </span>
    </div>
  )
}

/** Compact payments card: net amount, collected vs refunded split, collection-rate ring. */
export function DashboardPaymentSummaryCard({
  summary,
  loading = false,
  error = null,
  onRetry,
  periodDays,
}: DashboardPaymentSummaryCardProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const empty =
    summary != null &&
    summary.collected === 0 &&
    summary.refunded === 0 &&
    summary.orderCount === 0 &&
    summary.refundCount === 0
  const total = summary ? summary.collected + summary.refunded : 0
  const collectedShare = summary && total > 0 ? (summary.collected / total) * 100 : 100

  return (
    <GlassCard strong className="flex min-w-0 flex-col gap-5 rounded-[var(--admin-radius-2xl)]">
      <DashboardCardHeader
        icon={Wallet}
        title={t('admin.dashboard.paymentSummary.title')}
        subtitle={t('admin.dashboard.paymentSummary.subtitle', { days: summary?.periodDays ?? periodDays })}
      />

      {loading ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          compact
          title={t('admin.dashboard.paymentSummary.errorTitle')}
          description={error}
          action={
            onRetry ? (
              <AdminButton type="button" variant="secondary" onClick={onRetry}>
                {t('admin.dashboard.retry')}
              </AdminButton>
            ) : undefined
          }
        />
      ) : !summary || empty ? (
        <EmptyState
          compact
          icon={<Wallet size={16} />}
          title={t('admin.dashboard.paymentSummary.emptyTitle')}
          description={t('admin.dashboard.paymentSummary.emptyDescription')}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-secondary-text">{t('admin.dashboard.paymentSummary.metrics.net')}</p>
              <p className="truncate text-2xl font-bold tabular-nums text-primary-text">
                {formatDashboardMoney(summary.net, locale)}
              </p>
            </div>
            <RateRing
              value={summary.collectionRate}
              label={`${t('admin.dashboard.paymentSummary.metrics.collectionRate')}: ${formatDashboardPercent(summary.collectionRate, locale)}`}
              text={formatDashboardPercent(Math.round(summary.collectionRate), locale)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex h-2 overflow-hidden rounded-full bg-support-error/70" aria-hidden>
              <span className="h-full bg-support-success" style={{ width: `${collectedShare}%` }} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-secondary-text">
                  <span className="size-2 rounded-full bg-support-success" aria-hidden />
                  {t('admin.dashboard.paymentSummary.metrics.collected')}
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-primary-text">
                  {formatDashboardMoney(summary.collected, locale)}
                  <span className="block text-xs font-normal text-secondary-text">
                    {t('admin.dashboard.paymentSummary.ordersCount', {
                      count: summary.orderCount,
                      formatted: formatDashboardNumber(summary.orderCount, locale),
                    })}
                  </span>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-secondary-text">
                  <span className="size-2 rounded-full bg-support-error/70" aria-hidden />
                  {t('admin.dashboard.paymentSummary.metrics.refunded')}
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-primary-text">
                  {formatDashboardMoney(summary.refunded, locale)}
                  <span className="block text-xs font-normal text-secondary-text">
                    {t('admin.dashboard.paymentSummary.refundsCount', {
                      count: summary.refundCount,
                      formatted: formatDashboardNumber(summary.refundCount, locale),
                    })}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </>
      )}
    </GlassCard>
  )
}
