// src/pages/admin/AdminPartnerOverviewPage.tsx — partners programme: the numbers and what waits for the team.
import { Banknote, ChevronLeft, CircleCheck, Clapperboard, PackageX, ShoppingBag, Store, TrendingUp, Upload, UserPlus, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getPartnerOverview } from '../../api/partnerAdmin'
import { RevenueAreaChart } from '../../components/admin/dashboard/charts/RevenueAreaChart'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { Delta, ErrorBlock, IconTile, LoadingBlock, PartnerLink, SectionCard, Segmented, type TileTone } from '../../components/admin/partners/hub/kit'
import { tierLabel, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { StatCard } from '../../components/admin/ui/StatCard'
import {
  ADMIN_PARTNER_APPLICATIONS_PATH,
  ADMIN_PARTNER_CONTENT_PATH,
  ADMIN_PARTNER_CONTENT_SETTINGS_PATH,
  ADMIN_PARTNER_DELIVERIES_PATH,
  ADMIN_PARTNER_LEVELS_PATH,
  ADMIN_PARTNER_LIST_PATH,
  ADMIN_PARTNER_UPLOADS_PATH,
  ADMIN_PARTNER_WITHDRAWALS_PATH,
} from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ContentOverview } from '../../types/partnerContentAdmin'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { cn } from '../../lib/cn'
import { governorateName } from '../../utils/partnerHub'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import type { OverviewPeriod } from '../../types/partnerAdmin'

const PERIODS: OverviewPeriod[] = ['today', '7d', 'month', '90d']

function WaitRow({ to, icon: Icon, title, hint, tone = 'accent' }: { to: string; icon: LucideIcon; title: string; hint?: string; tone?: TileTone }) {
  return (
    <Link
      to={to}
      className={cn('flex items-center gap-3 rounded-xl border border-primary-text/10 p-2.5 transition-colors hover:border-accent/40 hover:bg-accent/5', focusRingClasses)}
    >
      <IconTile tone={tone}><Icon size={17} /></IconTile>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold text-primary-text">{title}</span>
        {hint && <span className={cn('text-xs', tone === 'danger' ? 'text-support-error' : 'text-primary-text/70')}>{hint}</span>}
      </span>
      <ChevronLeft size={16} aria-hidden className="shrink-0 text-primary-text/40 ltr:rotate-180" />
    </Link>
  )
}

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
  const work: { to: string; icon: LucideIcon; title: string; tone?: TileTone }[] = content
    ? [
        { to: ADMIN_PARTNER_CONTENT_PATH, icon: Clapperboard, n: content.review, label: t('content.overview.review') },
        { to: ADMIN_PARTNER_UPLOADS_PATH, icon: Upload, n: content.uploads, label: t('content.overview.uploads') },
        { to: ADMIN_PARTNER_DELIVERIES_PATH, icon: PackageX, n: content.problems, label: t('content.overview.problems'), tone: 'danger' as const },
      ].filter((x) => x.n > 0).map(({ n, label, ...x }) => ({ ...x, title: `${label}: ${num(n)}` }))
    : []
  const maxLevel = Math.max(1, ...(data?.levels.distribution.map((d) => d.count) ?? [1]))
  const periodLabel = t(`overview.compareLabel.${period}`)

  return (
    <div className="flex flex-col gap-5">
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
          <div className={cn('grid gap-4 sm:grid-cols-2', data.headline.owed ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
            <StatCard
              strong
              icon={<TrendingUp size={16} />}
              label={t('overview.sales')}
              value={money(data.headline.sales.amount)}
              trend={<Delta percent={data.headline.sales.changePercent} suffix={periodLabel} />}
            />
            <StatCard
              strong
              icon={<ShoppingBag size={16} />}
              label={t('overview.orders')}
              value={num(data.headline.orders.count)}
              trend={<Delta percent={data.headline.orders.changePercent} suffix={periodLabel} />}
            />
            <StatCard
              strong
              icon={<Store size={16} />}
              label={t('overview.sellers')}
              value={`${num(data.headline.sellers.sold)} ${t('overview.of')} ${num(data.headline.sellers.total)}`}
              hint={t('overview.neverSold', { count: data.headline.sellers.neverSold })}
            />
            {data.headline.owed && (
              <StatCard
                strong
                icon={<Banknote size={16} />}
                label={t('overview.owed')}
                value={money(data.headline.owed.amount)}
                hint={t('overview.owedRequested', { amount: money(data.headline.owed.requested) })}
              />
            )}
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SectionCard
              title={t('overview.chart')}
              subtitle={t('overview.chartHint', { previous: money(data.headline.sales.previous), label: periodLabel })}
            >
              {data.series.some((p) => p.sales > 0 || p.orders > 0) ? (
                <RevenueAreaChart points={data.series.map((p) => ({ date: p.date, revenue: p.sales, orders: p.orders }))} metric="revenue" />
              ) : (
                <EmptyState title={t('overview.noSales')} />
              )}
            </SectionCard>

            <SectionCard title={t('overview.waiting')} subtitle={t('overview.waitingHint')}>
              <div className="flex flex-col gap-2.5">
                {w && w.applications.count > 0 ? (
                  <WaitRow
                    to={ADMIN_PARTNER_APPLICATIONS_PATH}
                    icon={UserPlus}
                    title={t('overview.applications', { count: w.applications.count })}
                    hint={w.applications.oldestAt ? t('overview.oldest', { date: date(w.applications.oldestAt) }) : undefined}
                  />
                ) : null}
                {w?.withdrawals && w.withdrawals.count > 0 ? (
                  <WaitRow
                    to={ADMIN_PARTNER_WITHDRAWALS_PATH}
                    icon={Banknote}
                    title={t('overview.withdrawals', { count: w.withdrawals.count, amount: money(w.withdrawals.amount) })}
                    hint={w.withdrawals.lateCount > 0 ? t('overview.late', { count: w.withdrawals.lateCount }) : undefined}
                    tone={w.withdrawals.lateCount > 0 ? 'danger' : 'success'}
                  />
                ) : null}
                {work.map((x) => <WaitRow key={x.to} {...x} />)}
                {(!w || (w.applications.count === 0 && !(w.withdrawals && w.withdrawals.count > 0))) && !work.length && (
                  <p className="flex items-center gap-2 rounded-xl bg-support-success/10 px-4 py-3 text-sm text-support-success"><CircleCheck size={16} aria-hidden />{t('overview.allClear')}</p>
                )}
                {w && w.applications.items.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-1.5 border-t border-primary-text/10 pt-3 text-xs text-primary-text/70">
                    {w.applications.items.map((a, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="truncate font-medium text-primary-text">{a.name}</span>
                        <span className="shrink-0 text-primary-text/70">{[a.governorate ? governorateName(a.governorate, lang) : '', date(a.createdAt)].filter(Boolean).join(' · ')}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </SectionCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard
              title={t('overview.top')}
              actions={
                <Link to={ADMIN_PARTNER_LIST_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                  {t('overview.allPartners')}
                </Link>
              }
            >
              {data.topPartners.length === 0 ? (
                <EmptyState title={t('overview.noTop')} />
              ) : (
                <ol className="flex flex-col divide-y divide-primary-text/10">
                  {data.topPartners.map((p, i) => (
                    <li key={p._id} className="flex items-center gap-3 py-2.5">
                      <span className="w-5 text-center text-xs tabular-nums text-primary-text/40">{num(i + 1)}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <PartnerLink id={p._id} name={p.name} className="truncate text-sm" />
                        <span className="text-xs text-primary-text/70">
                          <span dir="ltr">{p.code}</span> · {tierLabel(p.tier as never, lang)}
                        </span>
                      </span>
                      <span className="flex flex-col items-end text-end">
                        <span className="text-sm font-semibold tabular-nums text-primary-text">{money(p.sales)}</span>
                        <span className="text-xs text-primary-text/70">{t('overview.ordersCount', { count: p.orders })}</span>
                      </span>
                    </li>
                  ))}
                </ol>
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
