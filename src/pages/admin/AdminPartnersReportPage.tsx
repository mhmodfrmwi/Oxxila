// src/pages/admin/AdminPartnersReportPage.tsx — Reports → Partners: sales, commission and Excel for a period.
import { ArrowDownToLine, ArrowLeft, Download, Loader2, Receipt, ShoppingBag, Trophy, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { downloadPartnersExcel, getPartnersReport } from '../../api/partners'
import { RevenueBarChart } from '../../components/admin/dashboard/charts/RevenueBarChart'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { RankedBarList } from '../../components/admin/reports/RankedBarList'
import { ReportsFilterCard } from '../../components/admin/reports/ReportsFilterCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { StatCard } from '../../components/admin/ui/StatCard'
import { StatusBadge, type StatusBadgeTone } from '../../components/admin/ui/StatusBadge'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_WITHDRAWALS_PATH, ADMIN_REPORTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useLoyaltyReport } from '../../hooks/useLoyaltyReport'
import { cn } from '../../lib/cn'
import type { PartnersReport, PartnersReportRow, WithdrawalStatus } from '../../types/partner'
import { customerInitials } from '../../utils/adminOrdersFormat'
import { formatMoney } from '../../utils/formatProductPrice'

const cardClass = 'flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]'
const W_TONE: Record<WithdrawalStatus, StatusBadgeTone> = { pending: 'warning', approved: 'info', paid: 'success', rejected: 'danger' }

export function AdminPartnersReportPage() {
  const { t, i18n } = useTranslation('partner')
  const { t: tc } = useTranslation()
  const toast = useToast()
  const money = (v: number) => formatMoney(v, i18n.language)
  const report = useLoyaltyReport<PartnersReport>(getPartnersReport)
  const data = report.data
  const [exporting, setExporting] = useState<string | null>(null)
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue')
  const kpiIcon = (Icon: typeof Users) => (
    <span className="grid size-8 place-items-center rounded-xl bg-accent/15 text-accent">
      <Icon size={16} aria-hidden />
    </span>
  )

  async function exportExcel(partner?: string) {
    setExporting(partner ?? 'all')
    try {
      await downloadPartnersExcel({ ...report.params, ...(partner ? { partner } : {}) })
    } catch {
      toast.error(t('admin.report.exportFailed'))
    } finally {
      setExporting(null)
    }
  }

  const ranking = data?.ranking ?? []
  const rankOf = (r: PartnersReportRow) => ranking.indexOf(r) + 1
  const columns: DataTableColumn<PartnersReportRow>[] = [
    {
      id: 'rank',
      header: '#',
      cell: (r) => {
        const n = rankOf(r)
        const medal = ['bg-[#f3b33d]/20 text-[#d08300]', 'bg-primary-text/10 text-primary-text/70', 'bg-[#c27c4a]/20 text-[#c27c4a]'][n - 1]
        return (
          <span className={cn('grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums', medal && r.sales > 0 ? medal : 'text-primary-text/45')}>
            {n <= 3 && r.sales > 0 ? <Trophy size={13} aria-hidden /> : n}
          </span>
        )
      },
    },
    {
      id: 'name',
      header: t('admin.partners.partner'),
      cell: (r) => (
        <div className="flex min-w-[11rem] items-center gap-3">
          <AdminInitialsAvatar initials={customerInitials(r.name)} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-primary-text">{r.name}</span>
            <span className="text-xs text-primary-text/45" dir="ltr">
              {r.code} · {r.rate}%
            </span>
          </span>
        </div>
      ),
    },
    { id: 'orders', header: t('admin.partners.orders'), className: 'tabular-nums', cell: (r) => `${r.orders}${r.reversed ? ` (−${r.reversed})` : ''}` },
    { id: 'customers', header: t('admin.report.customers'), className: 'tabular-nums', cell: (r) => r.customers },
    { id: 'sales', header: t('admin.partners.sales'), className: 'tabular-nums', cell: (r) => money(r.sales) },
    {
      id: 'share',
      header: t('admin.report.share'),
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-primary-text/10">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, r.share)}%` }} />
          </span>
          <span className="text-xs tabular-nums">{r.share}%</span>
        </span>
      ),
    },
    { id: 'commission', header: t('admin.report.commission'), className: 'tabular-nums', cell: (r) => money(r.commission) },
    { id: 'challenges', header: t('admin.report.challenges'), className: 'tabular-nums', cell: (r) => money(r.challenges) },
    { id: 'total', header: t('admin.report.total'), className: 'tabular-nums', cell: (r) => <b className="text-primary-text">{money(r.total)}</b> },
    {
      id: 'excel',
      header: '',
      cell: (r) => (
        <button
          type="button"
          onClick={() => void exportExcel(r._id)}
          disabled={Boolean(exporting)}
          className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-accent hover:bg-accent/10', focusRingClasses)}
        >
          {exporting === r._id ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <Download size={12} aria-hidden />}
          Excel
        </button>
      ),
    },
  ]

  return (
    <>
      <Link to={ADMIN_REPORTS_PATH} className={cn('mb-3 inline-flex items-center gap-2 rounded-lg text-sm text-secondary-text hover:text-primary-text', focusRingClasses)}>
        <ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />
        {tc('admin.reports.index.back')}
      </Link>
      <AdminPageHeader
        title={t('admin.report.title')}
        subtitle={t('admin.report.subtitle')}
        actions={
          <AdminButton onClick={() => void exportExcel()} disabled={Boolean(exporting) || !data}>
            {exporting === 'all' ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Download size={14} aria-hidden />}
            {t('admin.report.exportAll')}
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
          reportPeriod={data ? { start: data.period.start, end: data.period.end, days: data.period.days } : null}
        />
        {report.error ? (
          <EmptyState title={t('admin.report.loadFailed')} description={report.error} />
        ) : (
          <>
            <div className="grid gap-[var(--admin-content-gap-tight)] sm:grid-cols-2 xl:grid-cols-4">
              <StatCard strong icon={kpiIcon(ShoppingBag)} label={t('admin.report.kpi.sales')} value={report.loading ? '…' : money(data?.totals.sales ?? 0)} hint={data ? t('admin.report.kpi.share', { value: data.totals.share }) : undefined} />
              <StatCard strong icon={kpiIcon(Receipt)} label={t('admin.report.kpi.orders')} value={report.loading ? '…' : String(data?.totals.orders ?? 0)} hint={data ? t('admin.report.kpi.partners', { count: data.totals.partners }) : undefined} />
              <StatCard strong icon={kpiIcon(Wallet)} label={t('admin.report.kpi.owed')} value={report.loading ? '…' : money(data?.totals.total ?? 0)} hint={data ? t('admin.report.kpi.split', { commission: money(data.totals.commission), challenges: money(data.totals.challenges) }) : undefined} />
              <StatCard strong icon={kpiIcon(ArrowDownToLine)} label={t('admin.report.kpi.paid')} value={report.loading ? '…' : money(data?.totals.paid ?? 0)} />
            </div>

            {data && data.totals.orders === 0 && !report.loading ? (
              <GlassCard strong className={cardClass}>
                <EmptyState title={t('admin.report.emptyTitle')} description={t('admin.report.emptyHelp')} />
              </GlassCard>
            ) : (
              <div className="grid gap-[var(--admin-content-gap-tight)] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <GlassCard strong className={cardClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-primary-text">{t('admin.report.chartTitle')}</h2>
                      <p className="text-xs text-secondary-text">
                        {t(data?.interval === 'weekly' ? 'admin.report.chartWeekly' : 'admin.report.chartDaily')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(['revenue', 'orders'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMetric(m)}
                          className={cn(
                            'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                            metric === m ? 'bg-accent text-on-emphasis' : 'border border-primary-text/10 bg-card text-secondary-text hover:bg-primary-text/[0.07]',
                            focusRingClasses,
                          )}
                        >
                          {t(`admin.report.metric.${m}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  {report.loading || !data ? (
                    <Skeleton className="h-64 rounded-2xl" />
                  ) : (
                    <RevenueBarChart
                      points={data.series.map((p) => ({ date: p.date, revenue: p.sales, orders: p.orders }))}
                      metric={metric}
                      maxBars={31}
                    />
                  )}
                </GlassCard>
                <GlassCard strong className={cardClass}>
                  <div>
                    <h2 className="text-base font-bold text-primary-text">{t('admin.report.topTitle')}</h2>
                    <p className="text-xs text-secondary-text">{t('admin.report.topHelp')}</p>
                  </div>
                  {report.loading ? (
                    <Skeleton className="h-48 rounded-2xl" />
                  ) : (
                    <RankedBarList
                      items={ranking
                        .filter((r) => r.sales > 0)
                        .slice(0, 6)
                        .map((r) => ({
                          id: r._id,
                          title: r.name,
                          subtitle: t('admin.report.topSub', { orders: r.orders, share: r.share }),
                          value: r.sales,
                          valueLabel: money(r.sales),
                        }))}
                    />
                  )}
                </GlassCard>
              </div>
            )}

            {data && (
              <div className="grid gap-[var(--admin-content-gap-tight)] md:grid-cols-2">
                <GlassCard strong className={cardClass}>
                  <div className="flex items-center gap-2.5">
                    {kpiIcon(Trophy)}
                    <h2 className="text-base font-bold text-primary-text">{t('admin.report.challengesTitle')}</h2>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      [t('admin.report.ch.count'), String(data.challengeSummary.count), t('admin.report.ch.confirmed', { count: data.challengeSummary.confirmed })],
                      [t('admin.report.ch.cash'), money(data.challengeSummary.cash), ''],
                      [t('admin.report.ch.points'), data.challengeSummary.points.toLocaleString('en-US'), ''],
                      [t('admin.report.ch.boosts'), String(data.challengeSummary.boosts), ''],
                    ].map(([label, value, hint]) => (
                      <div key={label} className="rounded-2xl bg-primary-text/[0.04] px-3 py-2.5">
                        <dt className="text-xs text-secondary-text">{label}</dt>
                        <dd className="mt-0.5 text-lg font-bold tabular-nums text-primary-text">{value}</dd>
                        {hint && <dd className="text-[11px] text-primary-text/45">{hint}</dd>}
                      </div>
                    ))}
                  </dl>
                </GlassCard>
                <GlassCard strong className={cardClass}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {kpiIcon(ArrowDownToLine)}
                      <h2 className="text-base font-bold text-primary-text">{t('admin.report.withdrawalsTitle')}</h2>
                    </div>
                    <Link to={ADMIN_PARTNER_WITHDRAWALS_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                      {t('admin.report.openWithdrawals')}
                    </Link>
                  </div>
                  <ul className="grid gap-2">
                    {(['pending', 'approved', 'paid', 'rejected'] as const).map((st) => {
                      const w = data.withdrawalSummary[st]
                      return (
                        <li key={st} className="flex items-center justify-between gap-3 rounded-2xl bg-primary-text/[0.04] px-3 py-2">
                          <span className="flex items-center gap-2">
                            <StatusBadge tone={W_TONE[st]}>{t(`status.${st}`)}</StatusBadge>
                            <span className="text-xs text-secondary-text">{t('admin.report.wCount', { count: w.count })}</span>
                          </span>
                          <b className="text-sm tabular-nums text-primary-text">{money(w.amount)}</b>
                        </li>
                      )
                    })}
                  </ul>
                </GlassCard>
              </div>
            )}

            <GlassCard strong className={cardClass}>
              <h2 className="text-base font-bold text-primary-text">{t('admin.report.ranking')}</h2>
              <DataTable columns={columns} rows={ranking} getRowId={(r) => r._id} loading={report.loading} emptyTitle={t('admin.partners.empty')} minWidth="980px" />
            </GlassCard>
          </>
        )}
      </div>
    </>
  )
}
