// The cards on the partner home page.
import { ArrowDownToLine, Copy, Percent, Share2, TrendingDown, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { HOME_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH } from '../../../config/routes'
import { useNow } from '../../../hooks/useNow'
import type { DashChallenge, HomePayload, RecentOrder } from '../../../types/partnerDash'
import { challengeUnit, dayLabel, daysTo, egp, isArabic, monthLabel, num, tierName, challengePath, rewardText } from '../../../utils/partnerDash'
import { discountLabel } from '../../../utils/partnerHub'
import { METRIC_ICON } from '../challengeLook'
import { Hint } from '../help/Hint'
import { MoreLink, OrderStateTag, Panel, TierIcon } from '../dashParts'
import { cn } from '../../../lib/cn'
import { useToast } from '../../../context/ToastContext'
import { FacebookIcon, TelegramIcon, WhatsAppIcon } from '../brandIcons'
import { Meter, PButton, PLink } from '../ui'
import '../../../styles/partners-work.css'

/** The money first: what can be taken out now, and the button that does it. */
export function BalanceCard({ data, stopped }: { data: HomePayload; stopped?: boolean }) {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card pp-bal flex flex-col justify-between gap-5 !p-5 lg:!p-6">
      <div>
        <div className="text-[14px] text-white/90">{t('pHome.available')}</div>
        <div className="pp-bal-v">{egp(t, data.balance.available)}</div>
        <div className="text-[13px] text-white/90">{stopped ? t('pHome.stillYours') : t('pHome.arrives', { days: data.payoutDays })}</div>
      </div>
      <div><PLink kind="w" to={PARTNERS_MONEY_PATH} icon={ArrowDownToLine}>{t('pHome.withdraw')}</PLink></div>
    </section>
  )
}

/** The money in one place: what can be taken out now, and where the rest is. */
export function MoneyHero({ data }: { data: HomePayload }) {
  const { t } = useTranslation('hub')
  const { balance } = data
  const minis: [string, number][] = [
    [t('pHome.onTheWay'), balance.onTheWay],
    [t('pHome.withdrawnTotal'), balance.withdrawn],
    [t('pHome.earnedTotal'), balance.earned],
  ]
  return (
    <section data-pt="balance" className="pp-card pp-bal flex flex-col justify-between gap-5 !p-5 lg:!p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="ph-line text-[14px] text-white/90">{t('pHome.available')}<Hint light topic="money" step="available" about={t('pHome.available')} /></div>
          <div className="pp-bal-v">{egp(t, balance.available)}</div>
          <div className="text-[13px] text-white/90">{t('pHome.arrives', { days: data.payoutDays })}</div>
        </div>
        <PLink kind="w" to={PARTNERS_MONEY_PATH} icon={ArrowDownToLine}>{t('pHome.withdraw')}</PLink>
      </div>
      <ul className="pp-bal-sub grid grid-cols-3 gap-3">
        {minis.map(([label, value]) => (
          <li key={label} className="min-w-0">
            <span className="block text-[13px] text-white/90">{label}</span>
            <b className="block truncate text-[15px] font-semibold">{egp(t, value)}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A number the partner checks often: what, how much, and one line of context. */
function Kpi({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div>
      <div className="pp-m pp-s">{label}</div>
      <div className="pp-num">{value}</div>
      {note ? <div className="pp-m pp-s mt-0.5">{note}</div> : null}
    </div>
  )
}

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

/** What happened to this month's orders with the code: placed, delivered, on the way, cancelled. */
export function Kpis({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const { month } = data
  const name = monthLabel(month.key, i18n.language)
  const s = month.byState ?? { onway: { count: 0, commission: 0 }, available: { count: month.orders, commission: 0 }, cancelled: { count: 0, commission: 0 } }
  const all = s.onway.count + s.available.count + s.cancelled.count
  return (
    <section aria-label={t('pHome.ordersTitle', { month: name })} className="pp-kpis c4">
      <Kpi label={t('pHome.oAll')} value={num(all)} note={t('pHome.oAllNote', { live: num(month.orders), amount: egp(t, month.placedSales) })} />
      <Kpi label={t('pHome.oDone')} value={num(s.available.count)} note={t('pHome.oDoneNote', { amount: egp(t, s.available.commission) })} />
      <Kpi label={t('pHome.oWay')} value={num(s.onway.count)} note={t('pHome.oWayNote', { amount: egp(t, s.onway.commission) })} />
      <Kpi label={t('pHome.oOff')} value={num(s.cancelled.count)} note={t('pHome.oOffNote')} />
    </section>
  )
}

/** The code in one card: the code, what the buyer gets, and the two things a partner does with it. */
export function CodeTicket({ data, onCopy, onShare }: { data: HomePayload; onCopy: () => void; onShare: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <section data-pt="code" className="pp-card pp-codec !p-5 lg:!p-6">
      <div className="ph-line pp-m pp-s">{t('yourCode')}<Hint topic="commission" step="use" about={t('yourCode')} /></div>
      <div className="pp-codec-v"><bdi dir="ltr">{data.code}</bdi></div>
      <p className="pp-m">{t('dash.buyerGets', { discount: discountLabel(t, data.discount) })}</p>
      <div className="mt-3 flex gap-2">
        <PButton icon={Share2} className="flex-1" onClick={onShare}>{t('dash.shareIt')}</PButton>
        <PButton kind="o" icon={Copy} className="flex-1" onClick={onCopy}>{t('dash.copy')}</PButton>
      </div>
    </section>
  )
}

export function LevelCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { level } = data
  const cur = level.current!
  const next = level.next
  return (
    <Panel hint={<Hint topic="levels" step="up" about={t('pHome.yourLevel')} />} title={t('pHome.yourLevel')} side={<MoreLink to={PARTNERS_LEVELS_PATH}>{t('pHome.levels')}</MoreLink>}>
      <div className="flex items-center justify-between gap-3 text-[14px]">
        <b className="flex items-center gap-1.5 font-semibold"><TierIcon tierKey={cur.key} plain size={18} />{tierName(cur, lang)} · <bdi dir="ltr">{cur.commissionRate}%</bdi></b>
        {next ? <span className="pp-m">{tierName(next, lang)} · <bdi dir="ltr">{next.commissionRate}%</bdi></span> : null}
      </div>
      <div className="my-2.5"><Meter percent={level.progress?.percent ?? 100} label={t('pHome.yourLevel')} /></div>
      {next ? <p>{t('pHome.missing', { amount: egp(t, next.missing), tier: tierName(next, lang) })}</p> : <p>{t('pHome.topLevel')}</p>}
      <div className="pp-m pp-s">
        {next && next.commissionRate !== cur.commissionRate ? t('pHome.rateWillBe', { rate: next.commissionRate }) : null}
        {!next && level.keptUntil ? t('pHome.keptUntil', { date: dayLabel(level.keptUntil, lang) }) : null}
      </div>
      {next && level.keptUntil ? <div className="pp-m pp-s">{t('pHome.keptUntil', { date: dayLabel(level.keptUntil, lang) })}</div> : null}
    </Panel>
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
            <li key={c._id} className="py-3 first:pt-0 last:pb-0">
              <Link to={challengePath(c._id)} className="pp-plain flex items-center gap-3 no-underline">
                <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><b className="truncate font-semibold">{isArabic(lang) ? c.nameAr : c.nameEn}</b><span className="pp-tag flex-none">{reward}</span></span>
                  <span className="pp-track my-1.5"><i><b style={{ width: `${Math.min(100, (c.progress / step.target) * 100)}%` }} /></i></span>
                  <span className="pp-m flex justify-between gap-2 text-[13px]"><span>{t('pHome.progressOf', { value: num(Math.min(c.progress, step.target)), target: challengeUnit(t, c.metric, step.target) })}</span>{c.endsAt ? <span>{t('pHome.daysLeft', { count: daysTo(c.endsAt, now) })}</span> : null}</span>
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

/** Ready links to send the code where partners usually post it. */
export function ShareKitCard({ data }: { data: HomePayload }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const url = `${window.location.origin}${HOME_PATH}?ref=${data.code}`
  const text = t('share.message', { code: data.code, discount: discountLabel(t, data.discount) })
  const full = encodeURIComponent(`${text}\n${url}`)
  const ways: [ReactNode, string, string, string][] = [
    [<WhatsAppIcon size={20} />, t('pHome.viaWhatsapp'), `https://wa.me/?text=${full}`, 'wa'],
    [<FacebookIcon size={20} />, t('pHome.viaFacebook'), `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, 'fb'],
    [<TelegramIcon size={20} />, t('pHome.viaTelegram'), `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, 'tg'],
  ]
  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      toast.success(t('share.messageCopied'))
    } catch {
      toast.error(t('share.failed'))
    }
  }
  return (
    <Panel title={t('pHome.shareKit')}>
      <p className="pp-m pp-s -mt-1.5 mb-3">{t('pHome.shareKitText')}</p>
      <div className="pw-share">
        {ways.map(([icon, label, href, brand]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="pw-sh">
            <span className={cn('pw-bi', brand)}>{icon}</span>
            {label}
          </a>
        ))}
      </div>
      <PButton kind="l" icon={Copy} full className="mt-2.5" onClick={() => void copyMessage()}>{t('pHome.copyMessage')}</PButton>
    </Panel>
  )
}
