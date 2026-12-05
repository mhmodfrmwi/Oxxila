// src/components/admin/dashboard/DashboardMarketingRow.tsx
import { Coins, TicketPercent } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getCouponsReport, getPointsReport } from '../../../api/loyalty'
import { ADMIN_REPORTS_COUPONS_PATH, ADMIN_REPORTS_POINTS_PATH } from '../../../config/routes'
import { useLoyaltyReport } from '../../../hooks/useLoyaltyReport'
import type { ReportPeriodPreset } from '../../../types/adminReports'
import type { CouponsReport, PointsReport } from '../../../types/loyalty'
import {
  formatDashboardMoney,
  formatDashboardNumber,
  formatDashboardPercent,
} from '../../../utils/adminDashboardFormat'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { Sparkline } from './charts/Sparkline'
import { DashboardCardHeader } from './DashboardCardHeader'

function MetricGrid({ items }: { items: readonly { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="truncate text-[0.68rem] text-secondary-text">{item.label}</dt>
          <dd className="truncate text-base font-bold tabular-nums text-primary-text">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function CardBody({
  loading,
  error,
  empty,
  emptyTitle,
  emptyIcon,
  children,
}: {
  loading: boolean
  error: string | null
  empty: boolean
  emptyTitle: string
  emptyIcon: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-3" aria-hidden>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }
  if (error) return <EmptyState compact title={t('admin.dashboard.marketing.errorTitle')} description={error} />
  if (empty) return <EmptyState compact icon={emptyIcon} title={emptyTitle} />
  return <>{children}</>
}

/** Coupons + loyalty points snapshots for the selected period (needs reports.read). */
export function DashboardMarketingCards({ period }: { period: ReportPeriodPreset }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const coupons = useLoyaltyReport<CouponsReport>(getCouponsReport)
  const points = useLoyaltyReport<PointsReport>(getPointsReport)
  const { setPeriod: setCouponsPeriod } = coupons
  const { setPeriod: setPointsPeriod } = points

  useEffect(() => {
    setCouponsPeriod(period)
    setPointsPeriod(period)
    // setPeriod is recreated every render; only the selected period matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period])

  const ck = coupons.data?.kpis
  const pk = points.data?.kpis

  return (
    <>
      <GlassCard strong className="flex min-w-0 flex-col gap-5 rounded-[var(--admin-radius-2xl)]">
        <DashboardCardHeader
          icon={TicketPercent}
          title={t('admin.dashboard.marketing.coupons.title')}
          subtitle={t('admin.dashboard.marketing.coupons.subtitle')}
          link={{ to: ADMIN_REPORTS_COUPONS_PATH, label: t('admin.dashboard.marketing.report') }}
        />
        <CardBody
          loading={coupons.loading}
          error={coupons.error}
          empty={!ck || ck.couponOrders === 0}
          emptyTitle={t('admin.dashboard.marketing.coupons.empty')}
          emptyIcon={<TicketPercent size={16} />}
        >
          {ck ? (
            <>
              <MetricGrid
                items={[
                  { label: t('admin.dashboard.marketing.coupons.orders'), value: formatDashboardNumber(ck.couponOrders, locale) },
                  { label: t('admin.dashboard.marketing.coupons.discount'), value: formatDashboardMoney(ck.discountGiven, locale) },
                  { label: t('admin.dashboard.marketing.coupons.share'), value: formatDashboardPercent(ck.shareOfSales, locale) },
                ]}
              />
              <Sparkline values={(coupons.data?.daily ?? []).map((d) => d.netSales)} className="h-10" />
            </>
          ) : null}
        </CardBody>
      </GlassCard>

      <GlassCard strong className="flex min-w-0 flex-col gap-5 rounded-[var(--admin-radius-2xl)]">
        <DashboardCardHeader
          icon={Coins}
          title={t('admin.dashboard.marketing.points.title')}
          subtitle={t('admin.dashboard.marketing.points.subtitle', {
            count: pk?.holders ?? 0,
            formatted: formatDashboardNumber(pk?.holders ?? 0, locale),
          })}
          link={{ to: ADMIN_REPORTS_POINTS_PATH, label: t('admin.dashboard.marketing.report') }}
        />
        <CardBody
          loading={points.loading}
          error={points.error}
          empty={!pk || (pk.issued === 0 && pk.redeemed === 0 && pk.outstanding === 0)}
          emptyTitle={t('admin.dashboard.marketing.points.empty')}
          emptyIcon={<Coins size={16} />}
        >
          {pk ? (
            <>
              <MetricGrid
                items={[
                  { label: t('admin.dashboard.marketing.points.issued'), value: formatDashboardNumber(pk.issued, locale) },
                  { label: t('admin.dashboard.marketing.points.redeemed'), value: formatDashboardNumber(pk.redeemed, locale) },
                  { label: t('admin.dashboard.marketing.points.outstanding'), value: formatDashboardNumber(pk.outstanding, locale) },
                ]}
              />
              <div className="space-y-1.5">
                <div className="flex h-2 overflow-hidden rounded-full bg-primary-text/10" aria-hidden>
                  <span
                    className="h-full bg-accent"
                    style={{ width: `${pk.issued > 0 ? Math.min((pk.redeemed / pk.issued) * 100, 100) : 0}%` }}
                  />
                </div>
                <p className="text-[0.68rem] text-secondary-text">
                  {t('admin.dashboard.marketing.points.redemptionRate', {
                    rate: formatDashboardPercent(
                      pk.issued > 0 ? Math.round((pk.redeemed / pk.issued) * 1000) / 10 : 0,
                      locale,
                    ),
                  })}
                </p>
              </div>
            </>
          ) : null}
        </CardBody>
      </GlassCard>
    </>
  )
}
