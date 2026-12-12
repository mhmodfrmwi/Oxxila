// src/components/admin/dashboard/DashboardKpiGrid.tsx
import { DollarSign, MousePointerClick, ShoppingCart, ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ADMIN_PATH } from '../../../config/routes'
import type { DashboardKpis, DashboardRevenuePoint } from '../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatDashboardNumber,
  formatDashboardPercent,
  formatTrendLabel,
  invertedTrendTone,
  trendTone,
} from '../../../utils/adminDashboardFormat'
import { Skeleton } from '../ui/Skeleton'
import { StatCard } from '../ui/StatCard'
import { Sparkline } from './charts/Sparkline'

interface DashboardKpiGridProps {
  kpis: DashboardKpis | null
  loading?: boolean
  /** Revenue series for the period — drives the revenue / orders sparklines. */
  series?: readonly DashboardRevenuePoint[]
}

export function DashboardKpiGrid({ kpis, loading = false, series = [] }: DashboardKpiGridProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  if (loading || !kpis) {
    return (
      <div className="grid w-full grid-cols-2 gap-3 sm:gap-[var(--admin-content-gap-tight)] xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="admin-glass flex min-h-[var(--admin-kpi-min-height)] min-w-0 flex-1 flex-col gap-3 rounded-[var(--admin-radius-lg)] p-[var(--admin-card-pad-md)]"
            aria-hidden
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <section
      className="grid w-full grid-cols-2 gap-3 sm:gap-[var(--admin-content-gap-tight)] xl:grid-cols-4"
      aria-label={t('admin.dashboard.kpis.ariaLabel')}
    >
      <StatCard
        className="min-w-0 flex-1"
        icon={<DollarSign size={15} />}
        sparkline={<Sparkline values={series.map((p) => p.revenue)} />}
        label={t('admin.dashboard.kpis.totalRevenue')}
        value={formatDashboardMoney(kpis.totalRevenue.value, locale)}
        trend={formatTrendLabel(kpis.totalRevenue.trend, locale)}
        trendTone={trendTone(kpis.totalRevenue.trend)}
      />
      <Link
        to={`${ADMIN_PATH}/orders`}
        title={t('admin.dashboard.kpis.ordersLinkLabel')}
        className="flex min-w-0 rounded-[var(--admin-radius-lg)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <StatCard
          className="min-w-0 flex-1"
          icon={<ShoppingBag size={15} />}
          sparkline={<Sparkline values={series.map((p) => p.orders)} />}
          label={t('admin.dashboard.kpis.orders')}
          value={formatDashboardNumber(kpis.orders.value, locale)}
          trend={formatTrendLabel(kpis.orders.trend, locale)}
          trendTone={trendTone(kpis.orders.trend)}
        />
      </Link>
      <StatCard
        className="min-w-0 flex-1"
        icon={<MousePointerClick size={15} />}
        label={t('admin.dashboard.kpis.conversionRate')}
        value={formatDashboardPercent(kpis.conversionRate.value, locale)}
        trend={formatTrendLabel(kpis.conversionRate.trend, locale)}
        trendTone={trendTone(kpis.conversionRate.trend)}
      />
      <StatCard
        className="min-w-0 flex-1"
        icon={<ShoppingCart size={15} />}
        hint={t('admin.dashboard.kpis.activeCarts', {
          count: kpis.abandonedCart.activeCarts,
          formatted: formatDashboardNumber(kpis.abandonedCart.activeCarts, locale),
        })}
        label={t('admin.dashboard.kpis.abandonedCart')}
        value={formatDashboardPercent(kpis.abandonedCart.value, locale)}
        trend={formatTrendLabel(kpis.abandonedCart.trend, locale)}
        trendTone={invertedTrendTone(kpis.abandonedCart.trend)}
      />
    </section>
  )
}
