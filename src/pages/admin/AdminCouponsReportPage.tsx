// src/pages/admin/AdminCouponsReportPage.tsx
import {
  ArrowLeft,
  Banknote,
  Download,
  Loader2,
  PieChart,
  Receipt,
  ShoppingBag,
  TableProperties,
  TicketPercent,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { downloadCouponsReportCsv, getCouponsReport } from '../../api/loyalty'
import { CouponSourceBadge } from '../../components/admin/coupons/CouponSourceBadge'
import { COUPON_SOURCES, COUPON_SOURCE_META } from '../../components/admin/coupons/couponSourceMeta'
import { DashboardCardHeader } from '../../components/admin/dashboard/DashboardCardHeader'
import { DonutChart } from '../../components/admin/dashboard/charts/DonutChart'
import { RevenueAreaChart } from '../../components/admin/dashboard/charts/RevenueAreaChart'
import { RevenueBarChart } from '../../components/admin/dashboard/charts/RevenueBarChart'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { RankedBarList } from '../../components/admin/reports/RankedBarList'
import { ReportsFilterCard } from '../../components/admin/reports/ReportsFilterCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { StatCard } from '../../components/admin/ui/StatCard'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_REPORTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useLoyaltyReport } from '../../hooks/useLoyaltyReport'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import type { CouponSource, CouponsReport } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'

type CouponRow = CouponsReport['coupons'][number]
type SourceFilter = CouponSource | 'all'

const cardClass = 'flex flex-col gap-5 rounded-[var(--admin-radius-2xl)]'

export function AdminCouponsReportPage() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const toast = useToast()
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')
  const report = useLoyaltyReport<CouponsReport>(
    getCouponsReport,
    sourceFilter === 'all' ? {} : { source: sourceFilter },
  )
  const [exporting, setExporting] = useState(false)
  const data = report.data
  const money = (value: number) => formatCartPrice(value, locale)
  const number = (value: number) => new Intl.NumberFormat(locale).format(value)
  const percent = (value: number) => `${Math.round(value * 10) / 10}%`

  const sourceRows = useMemo(
    () =>
      COUPON_SOURCES.map((source) => {
        const row = data?.sources.find((entry) => entry.source === source)
        return {
          source,
          orders: row?.orders ?? 0,
          netSales: row?.netSales ?? 0,
          discountGiven: row?.discountGiven ?? 0,
        }
      }),
    [data?.sources],
  )
  const sourceTotal = sourceRows.reduce((sum, row) => sum + row.netSales, 0)

  const columns = useMemo<DataTableColumn<CouponRow>[]>(
    () => [
      {
        id: 'code',
        header: t('admin.reports.coupons.columns.code'),
        cell: (row) => (
          <div className="min-w-0">
            <p dir="ltr" className="font-mono text-sm font-semibold text-primary-text">{row.code}</p>
            {row.owner && <p className="truncate text-xs text-secondary-text">{row.owner.name}</p>}
          </div>
        ),
      },
      {
        id: 'source',
        header: t('admin.reports.coupons.columns.source'),
        cell: (row) => <CouponSourceBadge source={row.source} />,
      },
      {
        id: 'orders',
        header: t('admin.reports.coupons.columns.orders'),
        className: 'tabular-nums',
        cell: (row) => (
          <span className="text-sm text-primary-text">
            {number(row.orders)}
            <span className="text-xs text-secondary-text"> · {t('admin.reports.coupons.buyers', { count: row.uniqueBuyers })}</span>
          </span>
        ),
      },
      {
        id: 'gross',
        header: t('admin.reports.coupons.columns.gross'),
        className: 'tabular-nums',
        cell: (row) => <span className="text-sm text-secondary-text">{money(row.grossSales)}</span>,
      },
      {
        id: 'discount',
        header: t('admin.reports.coupons.columns.discount'),
        className: 'tabular-nums',
        cell: (row) => <span className="text-sm text-support-error">−{money(row.discountGiven)}</span>,
      },
      {
        id: 'net',
        header: t('admin.reports.coupons.columns.net'),
        headerClassName: 'text-end',
        className: 'text-end tabular-nums',
        cell: (row) => <span className="text-sm font-semibold text-primary-text">{money(row.netSales)}</span>,
      },
      {
        id: 'avg',
        header: t('admin.reports.coupons.columns.average'),
        headerClassName: 'text-end',
        className: 'text-end tabular-nums',
        cell: (row) => <span className="text-sm text-secondary-text">{money(row.averageOrder)}</span>,
      },
    ],
    // money / number are derived from locale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, t],
  )

  async function exportCsv() {
    setExporting(true)
    try {
      await downloadCouponsReportCsv(report.params)
    } catch (err) {
      toast.error(t('admin.reports.coupons.exportFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setExporting(false)
    }
  }

  const loadingValue = '…'
  const kpis = data?.kpis
  const discountRate = kpis && kpis.grossSales ? (kpis.discountGiven / kpis.grossSales) * 100 : 0
  const dailyPoints = (data?.daily ?? []).map((row) => ({ date: row.date, revenue: row.netSales, orders: row.orders }))
  const hasDaily = dailyPoints.some((point) => point.revenue > 0 || point.orders > 0)

  return (
    <>
      <Link
        to={ADMIN_REPORTS_PATH}
        className={cn('mb-3 inline-flex items-center gap-2 rounded-lg text-sm text-secondary-text hover:text-primary-text', focusRingClasses)}
      >
        <ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />
        {t('admin.reports.index.back')}
      </Link>
      <AdminPageHeader
        title={t('admin.reports.coupons.title')}
        subtitle={t('admin.reports.coupons.subtitle')}
        actions={
          <AdminButton type="button" variant="secondary" onClick={() => void exportCsv()} disabled={exporting || !data}>
            {exporting ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Download size={15} aria-hidden />}
            {t('admin.reports.coupons.export')}
          </AdminButton>
        }
      />

      <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
        <ReportsFilterCard
          period={report.period}
          dateFrom={report.dateFrom}
          dateTo={report.dateTo}
          onPeriodChange={report.setPeriod}
          onDateFromChange={report.setDateFrom}
          onDateToChange={report.setDateTo}
          showSearch={false}
          disabled={report.loading}
          reportPeriod={data ? { start: data.period.start, end: data.period.end, days: data.period.periodDays } : null}
        />

        <AdminTabs<SourceFilter>
          aria-label={t('admin.coupons.sourceFilter')}
          value={sourceFilter}
          onChange={setSourceFilter}
          disabled={report.loading}
          items={[
            { value: 'all', label: t('admin.coupons.allTypes') },
            ...COUPON_SOURCES.map((source) => ({ value: source, label: t(COUPON_SOURCE_META[source].labelKey) })),
          ]}
        />

        {report.error ? (
          <EmptyState title={t('admin.reports.coupons.loadFailed')} description={report.error} />
        ) : (
          <>
            <div className="grid gap-[var(--admin-content-gap-tight)] sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                strong
                icon={<ShoppingBag size={15} />}
                label={t('admin.reports.coupons.kpis.orders')}
                value={report.loading ? loadingValue : number(kpis?.couponOrders ?? 0)}
                hint={kpis ? t('admin.reports.coupons.kpis.shareOfOrders', { value: kpis.shareOfOrders }) : undefined}
              />
              <StatCard
                strong
                icon={<TrendingUp size={15} />}
                label={t('admin.reports.coupons.kpis.net')}
                value={report.loading ? loadingValue : money(kpis?.netSales ?? 0)}
                hint={kpis ? t('admin.reports.coupons.kpis.shareOfSales', { value: kpis.shareOfSales }) : undefined}
              />
              <StatCard
                strong
                icon={<TicketPercent size={15} />}
                label={t('admin.reports.coupons.kpis.discount')}
                value={report.loading ? loadingValue : money(kpis?.discountGiven ?? 0)}
                hint={kpis && kpis.grossSales ? t('admin.reports.coupons.kpis.discountRate', { value: percent(discountRate) }) : undefined}
              />
              <StatCard
                strong
                icon={<Receipt size={15} />}
                label={t('admin.reports.coupons.kpis.average')}
                value={report.loading ? loadingValue : money(kpis?.averageOrder ?? 0)}
              />
            </div>

            <div className="grid gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
              <GlassCard strong className={cardClass}>
                <DashboardCardHeader icon={PieChart} title={t('admin.reports.coupons.bySource')} subtitle={t('admin.reports.coupons.netNote')} />
                <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
                  <DonutChart
                    segments={sourceRows.map((row) => ({
                      id: row.source,
                      label: t(COUPON_SOURCE_META[row.source].labelKey),
                      value: row.netSales,
                      color: COUPON_SOURCE_META[row.source].color,
                    }))}
                    centerValue={report.loading ? loadingValue : money(sourceTotal)}
                    centerLabel={t('admin.reports.coupons.columns.net')}
                  />
                  <ul className="flex w-full min-w-0 flex-col gap-2">
                    {sourceRows.map((row) => {
                      const meta = COUPON_SOURCE_META[row.source]
                      const Icon = meta.icon
                      const share = sourceTotal ? (row.netSales / sourceTotal) * 100 : 0
                      const selected = sourceFilter === row.source
                      return (
                        <li key={row.source}>
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setSourceFilter(selected ? 'all' : row.source)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors',
                              focusRingClasses,
                              selected ? 'border-accent/50 bg-accent/10' : 'border-primary-text/10 hover:bg-primary-text/5',
                            )}
                          >
                            <span
                              className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                              style={{ background: `color-mix(in srgb, ${meta.color} 16%, transparent)`, color: meta.color }}
                            >
                              <Icon size={15} aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-medium text-primary-text">{t(meta.labelKey)}</span>
                                <span className="text-sm font-semibold text-primary-text tabular-nums">{money(row.netSales)}</span>
                              </span>
                              <span className="flex items-center justify-between gap-2 text-xs text-secondary-text">
                                <span className="truncate">
                                  {t('admin.reports.coupons.sourceOrders', { count: row.orders })}
                                  {row.discountGiven > 0 ? ` · −${money(row.discountGiven)}` : ''}
                                </span>
                                <span className="tabular-nums">{percent(share)}</span>
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </GlassCard>

              <GlassCard strong className={cardClass}>
                <DashboardCardHeader icon={Banknote} title={t('admin.reports.coupons.dailyTitle')} subtitle={t('admin.reports.coupons.dailyHint')} />
                {hasDaily ? (
                  dailyPoints.length >= 3 ? (
                    <RevenueAreaChart points={dailyPoints} metric="revenue" />
                  ) : (
                    <RevenueBarChart points={dailyPoints} />
                  )
                ) : (
                  <EmptyState compact title={report.loading ? loadingValue : t('admin.reports.coupons.noData')} />
                )}
              </GlassCard>
            </div>

            <DataTable
              aria-label={t('admin.reports.coupons.tableTitle')}
              columns={columns}
              rows={data?.coupons ?? []}
              getRowId={(row) => row.couponId}
              loading={report.loading}
              emptyTitle={t('admin.reports.coupons.noData')}
              toolbar={
                <DashboardCardHeader
                  icon={TableProperties}
                  title={t('admin.reports.coupons.tableTitle')}
                  subtitle={
                    sourceFilter === 'all'
                      ? t('admin.reports.coupons.tableHint')
                      : t(COUPON_SOURCE_META[sourceFilter].hintKey)
                  }
                />
              }
            />

            <GlassCard strong className={cardClass}>
              <DashboardCardHeader icon={Trophy} title={t('admin.reports.coupons.topReferrers')} subtitle={t('admin.reports.coupons.topReferrersHint')} />
              {(data?.topReferrers.length ?? 0) === 0 ? (
                <EmptyState compact title={report.loading ? loadingValue : t('admin.reports.coupons.noReferrers')} />
              ) : (
                <RankedBarList
                  items={data!.topReferrers.map((row) => ({
                    id: row.userId,
                    title: row.name,
                    subtitle: (
                      <>
                        <span dir="ltr" className="font-mono">{row.referralCode ?? '—'}</span>
                        {' · '}
                        {t('admin.reports.coupons.referrerMeta', { orders: row.orders, buyers: row.uniqueBuyers })}
                      </>
                    ),
                    value: row.netSales,
                    valueLabel: money(row.netSales),
                  }))}
                />
              )}
            </GlassCard>
          </>
        )}
      </div>
    </>
  )
}
