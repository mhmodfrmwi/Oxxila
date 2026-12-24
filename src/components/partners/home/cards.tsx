// The cards on the partner home page.
import { CircleCheck, Clock, Percent, Share2, ShoppingBag, TrendingDown, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_CHALLENGES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH } from '../../../config/routes'
import { useNow } from '../../../hooks/useNow'
import { usePartnerShare } from '../../../hooks/usePartnerShare'
import type { DashChallenge, HomePayload, RecentOrder } from '../../../types/partnerDash'
import { challengeUnit, dayLabel, daysTo, egp, isArabic, lastDayLabel, monthLabel, num, sortTiers, tierName, challengePath, rewardText } from '../../../utils/partnerDash'
import { discountLabel } from '../../../utils/partnerHub'
import { METRIC_ICON } from '../challengeLook'
import { Hint } from '../help/Hint'
import { MoreLink, OrderStateTag, Panel, TierIcon } from '../dashParts'
import { cn } from '../../../lib/cn'
import { SourceIcon } from '../share/sources'
import { Meter, PButton } from '../ui'
import '../../../styles/partners-share.css'

/** This month's delivered sales, with the change from last month. Sits on the chart card. */
export function MonthTotal({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const trend = data.month.changePercent
  return (
    <span className="flex items-center gap-2" title={t('pHome.monthDelivered', { month: monthLabel(data.month.key, i18n.language) })}>
      <b className="text-[17px] font-semibold">{egp(t, data.month.sales)}</b>
      {trend !== null ? (
        <span className={cn('pp-tag !px-2 !py-0.5 !text-[12px]', trend >= 0 ? 'ok' : 'no')} title={t('pHome.vsLast')}>
          {trend >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}
          <bdi dir="ltr">{Math.abs(trend)}%</bdi>
        </span>
      ) : null}
    </span>
  )
}

type StatTone = 'v' | 'ok' | 'wa' | 'bl'

function StatCard({ icon: Icon, tone, label, value, note }: { icon: LucideIcon; tone: StatTone; label: string; value: number; note: ReactNode }) {
  return (
    <li className="pp-card ph-stat">
      <span className={cn('ph-dot', tone)}><Icon size={20} strokeWidth={1.8} aria-hidden /></span>
      <span className="lb">{label}</span>
      <b>{num(value)}</b>
      <span className="pp-m pp-s">{note}</span>
    </li>
  )
}

/** This month with the code in four numbers: placed, delivered, still on the way, and who bought. */
export function HomeStats({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const { month } = data
  const s = month.byState ?? { onway: { count: 0, commission: 0 }, holding: { count: 0, commission: 0 }, available: { count: month.orders, commission: 0 }, cancelled: { count: 0, commission: 0 } }
  const customers = month.customers ?? { count: 0, fresh: 0 }
  return (
    <ul aria-label={t('pHome.ordersTitle', { month: monthLabel(month.key, i18n.language) })} className="ph-stats">
      <StatCard icon={ShoppingBag} tone="v" label={t('pHome.sAll')} value={s.onway.count + s.holding.count + s.available.count + s.cancelled.count} note={s.cancelled.count ? t('pHome.sAllOff', { count: s.cancelled.count }) : t('pHome.sAllNote')} />
      <StatCard icon={CircleCheck} tone="ok" label={t('pHome.sDone')} value={s.available.count + s.holding.count} note={t('pHome.sMoney', { amount: egp(t, s.available.commission + s.holding.commission) })} />
      <StatCard icon={Clock} tone="wa" label={t('pHome.sWait')} value={s.onway.count} note={t('pHome.sMoney', { amount: egp(t, s.onway.commission) })} />
      <StatCard icon={Users} tone="bl" label={t('pHome.sPeople')} value={customers.count} note={t('pHome.sFresh', { count: customers.fresh })} />
    </ul>
  )
}

/** Where they are, how far the next level is, and the whole ladder under it. */
export function LevelCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { level } = data
  const cur = level.current!
  const next = level.next
  const tiers = sortTiers(level.tiers)
  return (
    <section className="pp-card ph-level">
      <div className="flex items-center gap-3.5">
        <TierIcon tierKey={cur.key} size={54} />
        <div className="min-w-0 flex-1">
          <div className="ph-line"><h2 className="pp-h2">{t('pHome.youAre', { tier: tierName(cur, lang) })}</h2><Hint topic="levels" step="up" about={t('pHome.yourLevel')} /></div>
          <p className="pp-m pp-s">{t('pHome.soldMonth', { amount: egp(t, level.monthSales) })}</p>
        </div>
        <div className="ph-rate"><b dir="ltr">{data.rate.total}%</b><span>{t('pHome.yourRate')}</span></div>
      </div>
      <div className="mt-4 mb-2"><Meter tall percent={level.progress?.percent ?? 100} label={t('pHome.yourLevel')} /></div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        {next ? (
          <span><Trans t={t} i18nKey="pHome.toNext" values={{ amount: egp(t, next.missing), tier: tierName(next, lang) }} components={{ b: <b className="font-semibold" /> }} /></span>
        ) : <span>{t('pHome.topLevel')}</span>}
        {level.keptUntil ? <span className="pp-m pp-s">{t('pHome.keptUntil', { date: lastDayLabel(level.keptUntil, lang) })}</span> : null}
      </div>
      <ol className="ph-ladder">
        {tiers.map((tier, i) => (
          <li key={tier.key} aria-current={tier.key === cur.key || undefined} className={i > cur.index ? 'later' : undefined}>
            <TierIcon tierKey={tier.key} index={i} plain size={22} />
            <b>{tierName(tier, lang)}</b>
            <span dir="ltr">{tier.commissionRate}%</span>
          </li>
        ))}
      </ol>
      <MoreLink to={PARTNERS_LEVELS_PATH}>{t('pHome.levelsMore')}</MoreLink>
    </section>
  )
}

export function RateCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  return (
    <Panel title={t('pHome.yourRate')}>
      <div className="flex items-center gap-3.5">
        <span className="pp-ti !size-12"><Percent size={22} strokeWidth={1.7} aria-hidden /></span>
        <div>
          <div className="pp-num" dir="ltr">{data.rate.total}%</div>
          <div className="pp-m">{t('pHome.rateText')}</div>
        </div>
      </div>
      <div className="pp-m pp-s mt-3.5 border-t border-[var(--pp-line)] pt-3">
        {t('pHome.discountText', { discount: discountLabel(t, data.discount) })}
        {data.rate.boost > 0 && data.rate.boostUntil ? ` ${t('pHome.boostText', { boost: data.rate.boost, date: dayLabel(data.rate.boostUntil, i18n.language) })}` : ''}
      </div>
    </Panel>
  )
}

/** What the next step of a challenge asks, and what it pays. */
function challengeStep(c: DashChallenge) {
  const level = c.levels.find((l) => c.progress < l.target) ?? c.levels[c.levels.length - 1]
  return level
}

const PERIODS = ['day', 'week', 'month']

export function ChallengesCard({ challenges }: { challenges: DashChallenge[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const now = useNow()
  return (
    <Panel title={t('pHome.challenges')} side={<MoreLink to={PARTNERS_CHALLENGES_PATH}>{t('pHome.all')}</MoreLink>}>
      <ul className="ph-chal">
        {challenges.map((c) => {
          const step = challengeStep(c)
          if (!step) return null
          const Icon = METRIC_ICON[c.metric] ?? METRIC_ICON.orders
          const done = c.progress >= step.target
          return (
            <li key={c._id}>
              <Link to={challengePath(c._id)} className="pp-plain">
                <span className={cn('ph-dot', done ? 'ok' : 'v')}>{done ? <CircleCheck size={19} strokeWidth={1.9} aria-hidden /> : <Icon size={19} strokeWidth={1.8} aria-hidden />}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate">{PERIODS.includes(c.period) ? <span className="pp-m">{t(`pHome.period.${c.period}`)} · </span> : null}<b className="font-semibold">{isArabic(lang) ? c.nameAr : c.nameEn}</b></span>
                    <b className="flex-none font-semibold text-[var(--pp-ok)]">{rewardText(t, step.rewardType, step.value)}</b>
                  </span>
                  <span className="my-1.5 block"><Meter percent={(c.progress / step.target) * 100} label={isArabic(lang) ? c.nameAr : c.nameEn} /></span>
                  <span className="pp-m flex justify-between gap-2 text-[13px]">
                    <span>{done ? t('pHome.chalDone') : t('pHome.progressOf', { value: num(c.progress), target: challengeUnit(t, c.metric, step.target) })}</span>
                    {c.endsAt ? <span>{t('pHome.daysLeft', { count: daysTo(c.endsAt, now) })}</span> : null}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

/** «جالك منين»: this month's orders and visits by where the link was shared. */
export function SourcesCard({ data }: { data: HomePayload }) {
  const { t } = useTranslation('hub')
  const { share } = usePartnerShare()
  const rows = data.sources ?? []
  const traffic = data.traffic?.visitors ? data.traffic : null
  return (
    <Panel title={t('pHome.sources')} side={rows.length ? <span className="pp-m pp-s">{t('pHome.sinceMonth')}</span> : undefined}>
      {traffic ? (
        <dl className="ph-traffic">
          {(['visitors', 'carts', 'buyers'] as const).map((key) => (
            <div key={key}><dt>{t(`pHome.traffic.${key}`)}</dt><dd>{num(traffic[key])}</dd></div>
          ))}
        </dl>
      ) : null}
      {rows.length ? (
        <ul className="ph-src">
          {rows.slice(0, 6).map((row) => (
            <li key={row.via}>
              <SourceIcon via={row.via} size={34} />
              <span className="min-w-0 flex-1 truncate font-medium">{t(`share.via.${row.via}`)}</span>
              <span className="text-end leading-snug"><b>{t('pHome.unitOrders', { count: row.orders })}</b><small>{t('pHome.visits', { count: row.visits })}</small></span>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="pp-m">{t('pHome.sourcesEmpty')}</p>
          <PButton kind="l" icon={Share2} full className="mt-3" onClick={share}>{t('dash.shareCode')}</PButton>
        </>
      )}
    </Panel>
  )
}

export function OrdersCard({ orders }: { orders: RecentOrder[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  return (
    <Panel flat title={t('pHome.recentOrders')} side={<MoreLink to={PARTNERS_MONEY_PATH}>{t('pHome.allMoves')}</MoreLink>}>
      {orders.length === 0 ? (
        <p className="pp-m px-5 py-8 text-center">{t('dash.emptyOrdersText')}</p>
      ) : (
        <>
          <table className="pp-tb hidden lg:table">
            <thead>
              <tr>
                <th scope="col">{t('pMoney.cols.order')}</th><th scope="col">{t('pMoney.cols.date')}</th><th scope="col">{t('pMoney.cols.customer')}</th>
                <th scope="col">{t('pMoney.cols.base')}</th><th scope="col">{t('pMoney.cols.commission')}</th><th scope="col">{t('pMoney.cols.state')}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><b className="font-semibold" dir="ltr">{o.orderRef}</b></td>
                  <td>{dayLabel(o.createdAt, lang)}</td>
                  <td>{o.customer}</td>
                  <td>{egp(t, o.base)}</td>
                  <td><b className="font-semibold">{o.state === 'cancelled' ? egp(t, 0) : egp(t, o.commission)}</b></td>
                  <td><OrderStateTag state={o.state} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="pp-lines px-4 lg:hidden">
            {orders.slice(0, 5).map((o) => (
              <li key={o._id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <b className="block font-semibold"><bdi dir="ltr">{o.orderRef}</bdi></b>
                  <span className="pp-m pp-s">{dayLabel(o.createdAt, lang)} · {o.customer} · {egp(t, o.base)}</span>
                </div>
                <div className="flex flex-none flex-col items-end gap-0.5"><b>{o.state === 'cancelled' ? egp(t, 0) : egp(t, o.commission)}</b><OrderStateTag state={o.state} /></div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="h-1.5" />
    </Panel>
  )
}
