// The cards on the partner home page.
import { ArrowDownToLine, ChartNoAxesColumn, Copy, Percent, Share2, ShoppingBag, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_CHALLENGES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH } from '../../../config/routes'
import { useNow } from '../../../hooks/useNow'
import type { DashChallenge, HomePayload, RecentOrder } from '../../../types/partnerDash'
import { challengeUnit, dayLabel, daysTo, egp, isArabic, monthLabel, num, tierName, challengePath, rewardText } from '../../../utils/partnerDash'
import { discountLabel } from '../../../utils/partnerHub'
import { Art } from '../art'
import { METRIC_ICON, periodTone } from '../challengeLook'
import { MoreLink, OrderStateTag, Panel, Ring, Stat } from '../dashParts'
import { PButton, PLink, Ticket } from '../ui'

/** The money first: what can be taken out now, and the button that does it. */
export function BalanceCard({ data, stopped }: { data: HomePayload; stopped?: boolean }) {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card pp-bal flex flex-col justify-between gap-5 !p-5 lg:!p-6">
      <Art name="wallet" size={150} className="art" />
      <div>
        <div className="text-[13.5px] text-white/90">{t('pHome.available')}</div>
        <div className="pp-bal-v">{egp(t, data.balance.available)}</div>
        <div className="text-[12.5px] text-white/90">{stopped ? t('pHome.stillYours') : t('pHome.arrives', { days: data.payoutDays })}</div>
      </div>
      <div><PLink kind="w" to={PARTNERS_MONEY_PATH} icon={ArrowDownToLine} className="!min-h-[42px] !px-6">{t('pHome.withdraw')}</PLink></div>
    </section>
  )
}

export function Kpis({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const { balance, month } = data
  const name = monthLabel(month.key, i18n.language)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
      <Stat icon={Truck} tone="t-wa" label={t('pHome.onTheWay')} value={egp(t, balance.onTheWay)} note={t('pHome.onTheWayText')} className="max-lg:order-3 max-lg:col-span-2 max-lg:!flex-row" />
      <Stat
        icon={ChartNoAxesColumn}
        tone="t-ok"
        label={t('pHome.monthSales', { month: name })}
        value={egp(t, month.sales)}
        note={month.changePercent === null ? t('pHome.placed', { amount: egp(t, month.placedSales) }) : t(month.changePercent >= 0 ? 'pHome.moreThan' : 'pHome.lessThan', { percent: Math.abs(month.changePercent) })}
      />
      <Stat icon={ShoppingBag} tone="t-v" label={t('pHome.monthOrders')} value={num(month.orders)} note={t('pHome.sinceFirst', { month: name })} />
    </div>
  )
}

/** The code as the paper ticket, with the two things a partner does with it. */
export function CodeTicket({ data, onCopy, onShare }: { data: HomePayload; onCopy: () => void; onShare: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <div className="flex flex-col justify-center gap-2.5 rounded-[18px] bg-[var(--pp-soft)] p-3.5">
      <Ticket code={data.code} size="s"><span>{t('dash.buyerGets', { discount: discountLabel(t, data.discount) })}</span></Ticket>
      <div className="flex gap-2">
        <PButton kind="w" icon={Copy} className="flex-1" onClick={onCopy}>{t('dash.copy')}</PButton>
        <PButton icon={Share2} className="flex-1" onClick={onShare}>{t('dash.shareIt')}</PButton>
      </div>
    </div>
  )
}

export function LevelCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { level } = data
  const cur = level.current!
  const next = level.next
  return (
    <Panel title={t('pHome.yourLevel')} side={<MoreLink to={PARTNERS_LEVELS_PATH}>{t('pHome.levels')}</MoreLink>}>
      <div className="flex items-center gap-3.5">
        <Ring percent={level.progress?.percent ?? 100}>{cur.commissionRate}%</Ring>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold">{tierName(cur, lang)}</div>
          {next ? <div>{t('pHome.missing', { amount: egp(t, next.missing), tier: tierName(next, lang) })}</div> : <div>{t('pHome.topLevel')}</div>}
          <div className="pp-m pp-s">
            {next ? t('pHome.rateWillBe', { rate: next.commissionRate }) : null}
            {!next && level.keptUntil ? t('pHome.keptUntil', { date: dayLabel(level.keptUntil, lang) }) : null}
          </div>
          {next && level.keptUntil ? <div className="pp-m pp-s">{t('pHome.keptUntil', { date: dayLabel(level.keptUntil, lang) })}</div> : null}
        </div>
      </div>
    </Panel>
  )
}

export function RateCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  return (
    <Panel title={t('pHome.yourRate')}>
      <div className="flex items-center gap-3.5">
        <span className="pp-ic !size-[70px] !rounded-[24px]"><Percent size={28} strokeWidth={1.7} aria-hidden /></span>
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

export function ChallengesCard({ challenges }: { challenges: DashChallenge[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const now = useNow()
  return (
    <Panel title={t('pHome.challenges')} side={<MoreLink to={PARTNERS_CHALLENGES_PATH}>{t('pHome.all')}</MoreLink>}>
      <ul className="pp-lines">
        {challenges.map((c) => {
          const step = challengeStep(c)
          if (!step) return null
          const Icon = METRIC_ICON[c.metric] ?? METRIC_ICON.orders
          const reward = rewardText(t, step.rewardType, step.value)
          return (
            <li key={c._id} className={`${periodTone(c.period)} py-3 first:pt-0 last:pb-0`}>
              <Link to={challengePath(c._id)} className="pp-plain flex items-center gap-3 no-underline">
                <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><b className="truncate font-semibold">{isArabic(lang) ? c.nameAr : c.nameEn}</b><b className="flex-none text-[var(--pp-ok)]">{reward}</b></span>
                  <span className="pp-track my-1.5"><i><b style={{ width: `${Math.min(100, (c.progress / step.target) * 100)}%` }} /></i></span>
                  <span className="pp-m flex justify-between gap-2 text-xs"><span>{t('pHome.progressOf', { value: num(Math.min(c.progress, step.target)), target: challengeUnit(t, c.metric, step.target) })}</span>{c.endsAt ? <span>{t('pHome.daysLeft', { count: daysTo(c.endsAt, now) })}</span> : null}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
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
