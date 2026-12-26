// src/pages/admin/AdminPartnersReportPage.tsx — Reports → Partners: sales, net profit, ranking, campaign ROI, Excel and print for a period.
import { ArrowDownToLine, ArrowLeft, Download, Loader2, Printer, Receipt, ShoppingBag, Trophy, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { downloadPartnersExcel, getPartnersReport } from '../../api/partners'
import { usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, DailyBars, KpiCard, StatusBadge, type StatusTone } from '../../components/admin/partners/hub/kit'
import { CampaignsCard } from '../../components/admin/partners/report/CampaignsCard'
import { ExpectedCard } from '../../components/admin/partners/report/ExpectedCard'
import { ProfitCard } from '../../components/admin/partners/report/ProfitCard'
import { RankingCard } from '../../components/admin/partners/report/RankingCard'
import { RankedBarList } from '../../components/admin/reports/RankedBarList'
import { ReportsFilterCard } from '../../components/admin/reports/ReportsFilterCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_WITHDRAWALS_PATH, ADMIN_REPORTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useLoyaltyReport } from '../../hooks/useLoyaltyReport'
import { cn } from '../../lib/cn'
import type { PartnersReport, WithdrawalStatus } from '../../types/partner'
import { formatMoney } from '../../utils/formatProductPrice'
import { printPartnersReport } from '../../utils/printPartnersReport'

const cardClass = 'flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]'
const W_TONE: Record<WithdrawalStatus, StatusTone> = { pending: 'warn', approved: 'info', paid: 'ok', rejected: 'danger', cancelled: 'neutral' }

export function AdminPartnersReportPage() {
  const { t, i18n } = useTranslation('partner')
  const { t: tc } = useTranslation()
  const { t: tp } = usePT()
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
  const print = () => {
    if (data && !printPartnersReport(data, tp, i18n.language)) toast.error(tp('report.print.blocked'))
  }

  return (
    <div className="pa">
      <Link to={ADMIN_REPORTS_PATH} className={cn('mb-3 inline-flex items-center gap-2 rounded-lg text-sm text-secondary-text hover:text-primary-text', focusRingClasses)}>
        <ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />
        {tc('admin.reports.index.back')}
      </Link>
      <AdminPageHeader
        title={t('admin.report.title')}
        subtitle={t('admin.report.subtitle')}
        actions={
          <>
            <AdminButton variant="secondary" onClick={print} disabled={!data || report.loading}>
              <Printer size={14} aria-hidden />
              {tp('report.print.open')}
            </AdminButton>
            <AdminButton onClick={() => void exportExcel()} disabled={Boolean(exporting) || !data}>
              {exporting === 'all' ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Download size={14} aria-hidden />}
              {t('admin.report.exportAll')}
            </AdminButton>
          </>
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
              <KpiCard icon={<ShoppingBag size={16} />} label={t('admin.report.kpi.sales')} value={report.loading ? '…' : money(data?.totals.sales ?? 0)} note={data ? t('admin.report.kpi.share', { value: data.totals.share }) : undefined} />
              <KpiCard icon={<Receipt size={16} />} label={t('admin.report.kpi.orders')} value={report.loading ? '…' : String(data?.totals.orders ?? 0)} note={data ? t('admin.report.kpi.partners', { count: data.totals.partners }) : undefined} />
              <KpiCard icon={<Wallet size={16} />} label={t('admin.report.kpi.owed')} value={report.loading ? '…' : money(data?.totals.total ?? 0)} note={data ? t('admin.report.kpi.split', { commission: money(data.totals.commission), challenges: money(data.totals.challenges), campaigns: money(data.totals.campaigns) }) : undefined} />
              <KpiCard icon={<ArrowDownToLine size={16} />} label={t('admin.report.kpi.paid')} value={report.loading ? '…' : money(data?.totals.paid ?? 0)} />
            </div>

            {data?.profit && <ProfitCard profit={data.profit} />}
            {data?.profit && <ExpectedCard profit={data.profit} standing={data.standing} />}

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
                    <DailyBars
                      points={data.series.map((p) => ({ date: p.date, value: metric === 'revenue' ? p.sales : p.orders }))}
                      format={metric === 'revenue' ? money : (n) => new Intl.NumberFormat('en-US').format(n)}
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

            <RankingCard rows={ranking} loading={report.loading} costs={Boolean(data?.profit)} exporting={exporting} onExport={(id) => void exportExcel(id)} />
            {data && <CampaignsCard rows={data.campaigns} costs={Boolean(data.profit)} />}
          </>
        )}
      </div>
    </div>
  )
}
