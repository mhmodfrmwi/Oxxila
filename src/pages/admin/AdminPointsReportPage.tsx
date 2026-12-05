// src/pages/admin/AdminPointsReportPage.tsx
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Coins,
  Gift,
  Sparkles,
  Trophy,
  Wallet,
} from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getPointsReport } from '../../api/loyalty'
import { DashboardCardHeader } from '../../components/admin/dashboard/DashboardCardHeader'
import { DonutChart } from '../../components/admin/dashboard/charts/DonutChart'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { RewardTypeBadge } from '../../components/admin/loyalty/RewardTypeBadge'
import { RankedBarList } from '../../components/admin/reports/RankedBarList'
import { ReportsFilterCard } from '../../components/admin/reports/ReportsFilterCard'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { StatCard } from '../../components/admin/ui/StatCard'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_REPORTS_PATH } from '../../config/routes'
import { useLoyaltyReport } from '../../hooks/useLoyaltyReport'
import { cn } from '../../lib/cn'
import type { PointsKind, PointsReport } from '../../types/loyalty'

type RewardRow = PointsReport['rewardsRedeemed'][number]

/** Earning sources, grouped the way an admin thinks about them. */
const EARN_GROUPS: { id: string; kinds: PointsKind[]; color: string }[] = [
  { id: 'invites', kinds: ['referral_first', 'referral_repeat'], color: 'var(--accent)' },
  { id: 'purchases', kinds: ['purchase', 'referral_self'], color: 'var(--support-success)' },
  { id: 'signup', kinds: ['signup_bonus'], color: 'var(--support-info)' },
  { id: 'manual', kinds: ['admin_adjust'], color: 'var(--support-warning)' },
]

const cardClass = 'flex flex-col gap-5 rounded-[var(--admin-radius-2xl)]'

export function AdminPointsReportPage() {
  const { t, i18n } = useTranslation()
  const isAr = i18n.language.startsWith('ar')
  const report = useLoyaltyReport<PointsReport>(getPointsReport)
  const data = report.data
  const number = (value: number) => new Intl.NumberFormat(i18n.language).format(value)
  const pts = (value: number) => t('admin.loyalty.pointsValue', { count: value })
  const show = (value: number | undefined) => (report.loading ? '…' : pts(value ?? 0))

  /** Points earned in the period per group (confirmed + pending; reversed rows excluded). */
  const earned = useMemo(() => {
    const rows = data?.byKind ?? []
    return EARN_GROUPS.map((group) => {
      const matching = rows.filter((row) => group.kinds.includes(row.kind) && row.status !== 'reversed' && row.points > 0)
      return {
        ...group,
        points: matching.reduce((sum, row) => sum + row.points, 0),
        count: matching.reduce((sum, row) => sum + row.count, 0),
      }
    })
  }, [data?.byKind])
  const earnedTotal = earned.reduce((sum, row) => sum + row.points, 0)

  const outflow = useMemo(() => {
    if (!data) return []
    return [
      { id: 'redeemed', points: data.kpis.redeemed, icon: Gift, tone: 'text-accent bg-accent/12' },
      { id: 'reversed', points: data.kpis.reversed, icon: ArrowDownLeft, tone: 'text-support-error bg-support-error/10' },
      { id: 'pending', points: data.kpis.pending, icon: Clock, tone: 'text-support-warning bg-support-warning/12' },
    ]
  }, [data])

  const rewardColumns = useMemo<DataTableColumn<RewardRow>[]>(
    () => [
      {
        id: 'name',
        header: t('admin.reports.points.columns.reward'),
        cell: (row) => <span className="text-sm font-medium text-primary-text">{isAr ? row.nameAr : row.nameEn}</span>,
      },
      {
        id: 'type',
        header: t('admin.reports.points.columns.type'),
        cell: (row) => <RewardTypeBadge type={row.type} />,
      },
      {
        id: 'count',
        header: t('admin.reports.points.columns.claimed'),
        headerClassName: 'text-end',
        className: 'text-end tabular-nums',
        cell: (row) => <span className="text-sm text-primary-text">{number(row.count)}</span>,
      },
      {
        id: 'points',
        header: t('admin.reports.points.columns.pointsSpent'),
        headerClassName: 'text-end',
        className: 'text-end tabular-nums',
        cell: (row) => <span className="text-sm font-semibold text-primary-text">{pts(row.points)}</span>,
      },
    ],
    // number / pts derive from t and the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAr, t],
  )

  return (
    <>
      <Link
        to={ADMIN_REPORTS_PATH}
        className={cn('mb-3 inline-flex items-center gap-2 rounded-lg text-sm text-secondary-text hover:text-primary-text', focusRingClasses)}
      >
        <ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />
        {t('admin.reports.index.back')}
      </Link>
      <AdminPageHeader title={t('admin.reports.points.title')} subtitle={t('admin.reports.points.subtitle')} />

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

        {report.error ? (
          <EmptyState title={t('admin.reports.points.loadFailed')} description={report.error} />
        ) : (
          <>
            <div className="grid gap-[var(--admin-content-gap-tight)] sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                strong
                icon={<Sparkles size={15} />}
                label={t('admin.reports.points.kpis.issued')}
                value={show(data?.kpis.issued)}
                hint={data?.kpis.adjusted ? t('admin.reports.points.kpis.adjusted', { value: data.kpis.adjusted }) : undefined}
              />
              <StatCard strong icon={<Gift size={15} />} label={t('admin.reports.points.kpis.redeemed')} value={show(data?.kpis.redeemed)} />
              <StatCard
                strong
                icon={<Clock size={15} />}
                label={t('admin.reports.points.kpis.pending')}
                value={show(data?.kpis.pending)}
                hint={t('admin.reports.points.kpis.pendingHint')}
              />
              <StatCard
                strong
                icon={<Wallet size={15} />}
                label={t('admin.reports.points.kpis.outstanding')}
                value={show(data?.kpis.outstanding)}
                hint={data ? t('admin.reports.points.kpis.holders', { count: data.kpis.holders }) : undefined}
              />
            </div>

            <div className="grid gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <GlassCard strong className={cardClass}>
                <DashboardCardHeader
                  icon={ArrowUpRight}
                  title={t('admin.reports.points.sources.title')}
                  subtitle={t('admin.reports.points.sources.subtitle')}
                />
                {earnedTotal === 0 ? (
                  <EmptyState compact title={report.loading ? '…' : t('admin.reports.points.noData')} />
                ) : (
                  <div className="flex flex-col items-center gap-6 sm:flex-row">
                    <DonutChart
                      segments={earned.map((row) => ({
                        id: row.id,
                        label: t(`admin.reports.points.sources.${row.id}`),
                        value: row.points,
                        color: row.color,
                      }))}
                      centerValue={number(earnedTotal)}
                      centerLabel={t('admin.reports.points.sources.total')}
                    />
                    <ul className="flex w-full min-w-0 flex-col gap-3">
                      {earned.map((row) => (
                        <li key={row.id} className="flex items-start gap-3">
                          <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: row.color }} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="text-sm font-medium text-primary-text">{t(`admin.reports.points.sources.${row.id}`)}</span>
                              <span className="text-sm font-semibold text-primary-text tabular-nums">{pts(row.points)}</span>
                            </span>
                            <span className="block text-xs text-secondary-text">
                              {t(`admin.reports.points.sources.${row.id}Hint`)} · {t('admin.reports.points.sources.times', { count: row.count })}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </GlassCard>

              <GlassCard strong className={cardClass}>
                <DashboardCardHeader
                  icon={Coins}
                  title={t('admin.reports.points.outflow.title')}
                  subtitle={t('admin.reports.points.outflow.subtitle')}
                />
                <ul className="flex flex-col gap-3">
                  {outflow.map((row) => {
                    const Icon = row.icon
                    return (
                      <li key={row.id} className="flex items-center gap-3 rounded-xl border border-primary-text/10 px-3 py-3">
                        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', row.tone)}>
                          <Icon size={16} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-primary-text">{t(`admin.reports.points.outflow.${row.id}`)}</span>
                          <span className="block text-xs text-secondary-text">{t(`admin.reports.points.outflow.${row.id}Hint`)}</span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-primary-text tabular-nums">{pts(row.points)}</span>
                      </li>
                    )
                  })}
                  {!data && report.loading ? <li className="text-sm text-secondary-text">…</li> : null}
                </ul>
              </GlassCard>
            </div>

            <div className="grid gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <GlassCard strong className={cardClass}>
                <DashboardCardHeader icon={Trophy} title={t('admin.reports.points.topEarners')} subtitle={t('admin.reports.points.topEarnersHint')} />
                {(data?.topEarners.length ?? 0) === 0 ? (
                  <EmptyState compact title={report.loading ? '…' : t('admin.reports.points.noData')} />
                ) : (
                  <RankedBarList
                    items={data!.topEarners.map((row) => ({
                      id: row.userId,
                      title: row.name,
                      subtitle: t('admin.reports.points.balance', { value: row.balance }),
                      value: row.points,
                      valueLabel: `+${number(row.points)}`,
                    }))}
                  />
                )}
              </GlassCard>

              <DataTable
                aria-label={t('admin.reports.points.rewardsRedeemed')}
                columns={rewardColumns}
                rows={data?.rewardsRedeemed ?? []}
                getRowId={(row) => row.rewardId ?? row.nameEn}
                loading={report.loading}
                minWidth="30rem"
                emptyTitle={t('admin.reports.points.noRedemptions')}
                toolbar={
                  <DashboardCardHeader
                    icon={Gift}
                    title={t('admin.reports.points.rewardsRedeemed')}
                    subtitle={t('admin.reports.points.rewardsRedeemedHint')}
                  />
                }
              />
            </div>
          </>
        )}
      </div>
    </>
  )
}
