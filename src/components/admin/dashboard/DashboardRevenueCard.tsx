// src/components/admin/dashboard/DashboardRevenueCard.tsx
import { TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import type { DashboardRevenueChartData, RevenueInterval } from '../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatDashboardNumber,
} from '../../../utils/adminDashboardFormat'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { RevenueAreaChart, type RevenueChartMetric } from './charts/RevenueAreaChart'
import { RevenueBarChart } from './charts/RevenueBarChart'
import { DashboardCardHeader } from './DashboardCardHeader'

interface DashboardRevenueCardProps {
  chart: DashboardRevenueChartData | null
  loading?: boolean
  error?: string | null
  interval: RevenueInterval
  onIntervalChange: (interval: RevenueInterval) => void
  onRetry?: () => void
  periodDays: number
}

function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div className="inline-flex rounded-full border border-border-subtle bg-card p-0.5" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
            focusRingClasses,
            value === option.value
              ? 'bg-accent text-on-emphasis'
              : 'text-secondary-text hover:text-primary-text',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function DashboardRevenueCard({
  chart,
  loading = false,
  error = null,
  interval,
  onIntervalChange,
  onRetry,
  periodDays,
}: DashboardRevenueCardProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const [metric, setMetric] = useState<RevenueChartMetric>('revenue')
  const points = useMemo(() => chart?.points ?? [], [chart])

  const summary = useMemo(() => {
    const total = points.reduce((sum, p) => sum + p.revenue, 0)
    const orders = points.reduce((sum, p) => sum + p.orders, 0)
    const best = points.reduce<(typeof points)[number] | null>(
      (top, p) => (!top || p.revenue > top.revenue ? p : top),
      null,
    )
    return { total, orders, best, average: points.length ? total / points.length : 0 }
  }, [points])

  const formatDay = (raw: string) => {
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return raw
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(parsed)
  }

  const stats = [
    { key: 'total', label: t('admin.dashboard.revenue.summary.total'), value: formatDashboardMoney(summary.total, locale) },
    {
      key: 'average',
      label: t(
        interval === 'weekly'
          ? 'admin.dashboard.revenue.summary.weeklyAverage'
          : 'admin.dashboard.revenue.summary.dailyAverage',
      ),
      value: formatDashboardMoney(summary.average, locale),
    },
    {
      key: 'best',
      label: t('admin.dashboard.revenue.summary.best'),
      value: summary.best && summary.best.revenue > 0 ? formatDashboardMoney(summary.best.revenue, locale) : '—',
      hint: summary.best && summary.best.revenue > 0 ? formatDay(summary.best.date) : undefined,
    },
    { key: 'orders', label: t('admin.dashboard.revenue.summary.orders'), value: formatDashboardNumber(summary.orders, locale) },
  ]

  return (
    <GlassCard
      padding="lg"
      strong
      className="flex w-full min-w-0 flex-col gap-5 rounded-[var(--admin-radius-xl)]"
    >
      <DashboardCardHeader
        icon={TrendingUp}
        title={t('admin.dashboard.revenue.title')}
        subtitle={t('admin.dashboard.revenue.subtitle', { days: periodDays })}
        actions={
          <div className="flex flex-wrap gap-2">
            <SegmentedControl
              value={metric}
              onChange={setMetric}
              label={t('admin.dashboard.revenue.metricGroup')}
              options={[
                { value: 'revenue', label: t('admin.dashboard.revenue.metrics.revenue') },
                { value: 'orders', label: t('admin.dashboard.revenue.metrics.orders') },
              ]}
            />
            <SegmentedControl
              value={interval}
              onChange={onIntervalChange}
              label={t('admin.dashboard.revenue.intervalGroup')}
              options={[
                { value: 'daily', label: t('admin.dashboard.revenue.intervals.daily') },
                { value: 'weekly', label: t('admin.dashboard.revenue.intervals.weekly') },
              ]}
            />
          </div>
        }
      />

      {loading ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-60 w-full rounded-[var(--admin-radius-md)]" />
        </>
      ) : error ? (
        <EmptyState
          bare
          title={t('admin.dashboard.revenue.errorTitle')}
          description={error}
          className="min-h-60"
          action={
            onRetry ? (
              <AdminButton type="button" variant="secondary" onClick={onRetry}>
                {t('admin.dashboard.retry')}
              </AdminButton>
            ) : undefined
          }
        />
      ) : points.length === 0 || points.every((p) => p.revenue === 0 && p.orders === 0) ? (
        <EmptyState
          bare
          icon={<TrendingUp size={22} />}
          title={t('admin.dashboard.revenue.emptyTitle')}
          description={t('admin.dashboard.revenue.emptyDescription')}
          className="min-h-60"
        />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border-subtle bg-border-subtle sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.key} className="min-w-0 bg-[var(--admin-popover-bg)] px-3.5 py-2.5">
                <dt className="truncate text-[0.68rem] text-secondary-text">{stat.label}</dt>
                <dd className="flex items-baseline gap-1.5">
                  <span className="truncate text-base font-bold tabular-nums text-primary-text">{stat.value}</span>
                  {stat.hint ? <span className="truncate text-[0.65rem] text-secondary-text">{stat.hint}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
          {points.length >= 3 ? (
            <RevenueAreaChart points={points} metric={metric} />
          ) : (
            <RevenueBarChart points={points} />
          )}
        </>
      )}
    </GlassCard>
  )
}
