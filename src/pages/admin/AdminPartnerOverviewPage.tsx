// src/pages/admin/AdminPartnerOverviewPage.tsx — partners programme: the numbers and what waits for the team.
import { Banknote, CircleCheck, Clapperboard, PackageX, ShieldAlert, ShoppingBag, Store, TrendingDown, TrendingUp, Upload, UserPlus, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getPartnerOverview } from '../../api/partnerAdmin'
import { AdminPageHeader, ChartCard, DataTable, Delta, ErrorBlock, KpiCard, LoadingBlock, PartnerLink, SectionCard, Segmented, TaskList, TaskRow, type DataTableColumn } from '../../components/admin/partners/hub/kit'
import { tierLabel, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import {
  ADMIN_PARTNER_APPLICATIONS_PATH,
  ADMIN_PARTNER_CONTENT_PATH,
  ADMIN_PARTNER_CONTENT_SETTINGS_PATH,
  ADMIN_PARTNER_DELIVERIES_PATH,
  ADMIN_PARTNER_LEVELS_PATH,
  ADMIN_PARTNER_LIST_PATH,
  ADMIN_PARTNER_RISK_PATH,
  ADMIN_PARTNER_RULES_PATH,
  ADMIN_PARTNER_UPLOADS_PATH,
  ADMIN_PARTNER_WITHDRAWALS_PATH,
} from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ContentOverview } from '../../types/partnerContentAdmin'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { cn } from '../../lib/cn'
import { governorateName } from '../../utils/partnerHub'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import type { OverviewPeriod, PartnerOverview } from '../../types/partnerAdmin'

const PERIODS: OverviewPeriod[] = ['today', '7d', 'month', '90d']

/** Phase 5: «ربط Meta وقف». */
function MetaAlert({ content }: { content: ContentOverview }) {
  const { t } = usePT()
  if (!content.metaDown) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-support-error/35 bg-support-error/[0.07] px-4 py-3.5" role="alert" data-testid="meta-down-alert">
      <div className="min-w-0">
        <p className="text-sm font-bold text-primary-text">{t('content.overview.metaDownTitle')}</p>
        <p className="mt-0.5 text-sm text-primary-text/70">{t('content.overview.metaDownText')}</p>
        {content.metaError && <p className="mt-1 break-words text-xs text-support-error" dir="ltr">{content.metaError}</p>}
      </div>
      <Link to={ADMIN_PARTNER_CONTENT_SETTINGS_PATH} className={adminButtonClasses()}>{t('content.overview.reconnect')}</Link>
    </div>
  )
}

export function AdminPartnerOverviewPage() {
  const { t, i18n } = usePT()
  const { can } = useAdminPermissions()
  const lang = i18n.language
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const [period, setPeriod] = useState<OverviewPeriod>('month')
  const { data, loading, error, reload } = useApi((signal) => getPartnerOverview(period, { signal }), [period])

  const w = data?.waiting
  const content = can('partnerContent', 'read') ? (data as unknown as { content?: ContentOverview } | null)?.content : undefined
  const work: { to: string; icon: LucideIcon; title: string; late?: boolean }[] = content
    ? [
        { to: ADMIN_PARTNER_CONTENT_PATH, icon: Clapperboard, n: content.review, label: t('content.overview.review') },
        { to: ADMIN_PARTNER_UPLOADS_PATH, icon: Upload, n: content.uploads, label: t('content.overview.uploads') },
        { to: ADMIN_PARTNER_DELIVERIES_PATH, icon: PackageX, n: content.problems, label: t('content.overview.problems'), late: true },
      ].filter((x) => x.n > 0).map(({ n, label, ...x }) => ({ ...x, title: `${label}: ${num(n)}` }))
    : []
  const topCols: DataTableColumn<PartnerOverview['topPartners'][number]>[] = [
    { id: 'rank', header: '#', className: 'w-10 tabular-nums text-secondary-text', cell: (p) => num(data ? data.topPartners.indexOf(p) + 1 : 0) },
    { id: 'name', header: t('directory.col.partner'), cell: (p) => <PartnerLink id={p._id} name={p.name} className="truncate" /> },
    { id: 'code', header: t('directory.col.code'), cell: (p) => <span className="pa-mono">{p.code}</span> },
    { id: 'orders', header: t('overview.orders'), className: 'tabular-nums', cell: (p) => num(p.orders) },
    { id: 'sales', header: t('overview.sales'), className: 'tabular-nums font-semibold', cell: (p) => money(p.sales) },
  ]
  const maxLevel = Math.max(1, ...(data?.levels.distribution.map((d) => d.count) ?? [1]))
  const periodLabel = t(`overview.compareLabel.${period}`)

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('overview.title')}
        subtitle={t('overview.subtitle')}
        actions={
          <Segmented
            value={period}
            onChange={setPeriod}
            label={t('overview.period')}
            options={PERIODS.map((p) => ({ value: p, label: t(`overview.periods.${p}`) }))}
          />
        }
      />

      {error && !data ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <div className={cn('flex flex-col gap-5 transition-opacity', loading && 'opacity-60')}>
          {content && <MetaAlert content={content} />}
          <div className={cn('grid gap-3.5 sm:grid-cols-2', data.headline.owed ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
            <KpiCard
              icon={<TrendingUp size={16} />}
              label={t('overview.sales')}
              value={money(data.headline.sales.amount)}
              note={<Delta percent={data.headline.sales.changePercent} suffix={periodLabel} />}
            />
            <KpiCard
              icon={<ShoppingBag size={16} />}
              label={t('overview.orders')}
              value={num(data.headline.orders.count)}
              note={<Delta percent={data.headline.orders.changePercent} suffix={periodLabel} />}
            />
            <KpiCard
              icon={<Store size={16} />}
              label={t('overview.sellers')}
              value={`${num(data.headline.sellers.sold)} ${t('overview.of')} ${num(data.headline.sellers.total)}`}
              note={t('overview.neverSold', { count: data.headline.sellers.neverSold })}
            />
            {data.headline.owed && (
              <KpiCard
                icon={<Banknote size={16} />}
                label={t('overview.owed')}
                value={money(data.headline.owed.amount)}
                note={t('overview.owedRequested', { amount: money(data.headline.owed.requested) })}
              />
            )}
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <SectionCard title={t('overview.waiting')} subtitle={t('overview.waitingHint')}>
              <TaskList>
                {w && w.applications.count > 0 ? (
                  <TaskRow
                    to={ADMIN_PARTNER_APPLICATIONS_PATH}
                    icon={<UserPlus size={17} />}
                    title={t('overview.applications', { count: w.applications.count })}
                    sub={w.applications.oldestAt ? t('overview.oldest', { date: date(w.applications.oldestAt) }) : undefined}
                  />
                ) : null}
                {w?.withdrawals && w.withdrawals.count > 0 ? (
                  <TaskRow
                    to={ADMIN_PARTNER_WITHDRAWALS_PATH}
                    icon={<Banknote size={17} />}
                    title={t('overview.withdrawals', { count: w.withdrawals.count, amount: money(w.withdrawals.amount) })}
                    sub={w.withdrawals.lateCount > 0 ? t('overview.late', { count: w.withdrawals.lateCount }) : undefined}
                    late={w.withdrawals.lateCount > 0}
                  />
                ) : null}
                {w?.risk?.count ? <TaskRow to={ADMIN_PARTNER_RISK_PATH} icon={<ShieldAlert size={17} />} title={t('overview.risk', { count: w.risk.count })} sub={w.risk.held > 0 ? t('overview.riskHeld', { count: w.risk.held }) : undefined} late={w.risk.held > 0} /> : null}
                {w?.lowMargin ? <TaskRow to={ADMIN_PARTNER_RULES_PATH} icon={<TrendingDown size={17} />} title={t('overview.lowMargin', { count: w.lowMargin })} sub={t('overview.lowMarginSub')} late /> : null}
                {work.map((x) => <TaskRow key={x.to} to={x.to} icon={<x.icon size={17} />} title={x.title} late={x.late} />)}
              </TaskList>
              {(!w || (w.applications.count === 0 && !(w.withdrawals && w.withdrawals.count > 0) && !w.lowMargin && !w.risk?.count)) && !work.length && (
                <p className="flex items-center gap-2 rounded-xl bg-support-success/10 px-4 py-3 text-sm text-support-success"><CircleCheck size={16} aria-hidden />{t('overview.allClear')}</p>
              )}
              {w && w.applications.items.length > 0 && (
                <ul className="flex flex-col gap-1.5 border-t border-primary-text/10 pt-3 text-xs text-primary-text/70">
                  {w.applications.items.map((a, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span className="truncate font-medium text-primary-text">{a.name}</span>
                      <span className="shrink-0 text-primary-text/70">{[a.governorate ? governorateName(a.governorate, lang) : '', date(a.createdAt)].filter(Boolean).join(' · ')}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <ChartCard
              title={t('overview.chart')}
              subtitle={t('overview.chartHint', { previous: money(data.headline.sales.previous), label: periodLabel })}
              points={data.series.map((p) => ({ date: p.date, value: p.sales }))}
              empty={t('overview.noSales')}
            />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <SectionCard
              title={t('overview.top')}
              actions={
                <Link to={ADMIN_PARTNER_LIST_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                  {t('overview.allPartners')}
                </Link>
              }
            >
              {data.topPartners.length === 0 ? (
                <p className="rounded-xl bg-primary-text/[0.04] px-4 py-6 text-center text-sm text-secondary-text">{t('overview.noTop')}</p>
              ) : (
                <DataTable flat columns={topCols} rows={data.topPartners} getRowId={(p) => p._id} minWidth="420px" />
              )}
            </SectionCard>

            <SectionCard
              title={t('overview.levels')}
              actions={
                <Link to={ADMIN_PARTNER_LEVELS_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                  {t('overview.levelsSettings')}
                </Link>
              }
            >
              {!data.levels.enabled ? (
                <p className="rounded-xl bg-primary-text/[0.04] px-4 py-3 text-sm text-primary-text/60">{t('overview.levelsOff')}</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {data.levels.distribution.map((d) => (
                    <li key={d.key} className="flex flex-col gap-1.5">
                      <span className="flex justify-between text-sm">
                        <span className="font-medium text-primary-text">{tierLabel(d, lang)}</span>
                        <span className="tabular-nums text-primary-text/60">{t('overview.partnersCount', { count: d.count })}</span>
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-primary-text/[0.07]">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${(d.count / maxLevel) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  )
}
