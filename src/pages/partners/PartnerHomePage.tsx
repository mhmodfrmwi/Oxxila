// The partner's home: code, money on the way, the month, the level and the last orders.
import { ArrowDownToLine, ArrowLeft, ArrowUp, AtSign, ChartNoAxesColumn, Check, Clock, Copy, Megaphone, Percent, Share2, ShoppingBag, TrendingDown, Truck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { getPartnerHome, markLevelSeen } from '../../api/partnerDash'
import { Art } from '../../components/partners/art'
import { METRIC_ICON, periodTone } from '../../components/partners/challengeLook'
import { MonthChart, MoreLink, OrderStateTag, Panel, Ring, Stat } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { GiftBanner, TodoCard } from '../../components/partners/homeWork'
import { PButton, PLink, Banner, Empty, IconRow, PDialog, Skeleton, Ticket } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import type { DashChallenge, HomePayload, RecentOrder } from '../../types/partnerDash'
import { useNow } from '../../hooks/useNow'
import { challengeUnit, dayLabel, daysTo, egp, isArabic, monthLabel, num, tierName, challengePath, rewardText } from '../../utils/partnerDash'
import { discountLabel, firstName, formatDay } from '../../utils/partnerHub'
import { usePartner } from '../../components/partners/partnerContext'

export function PartnerHomePage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, reload, setData } = useLoad(getPartnerHome)
  const [today] = useState(() => new Date())
  const page = (children: React.ReactNode) => (
    <DashPage
      title={t('dash.hello', { name: firstName(shell.name) })}
      sub={formatDay(today, i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
    >
      {children}
    </DashPage>
  )
  if (failed && !data) {
    return page(
      <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>,
    )
  }
  if (!data) return page(<HomeSkeleton />)
  return page(<HomeBody data={data} onSeen={() => setData({ ...data, levelUp: null })} />)
}

/** Same boxes as the loaded page, so nothing jumps when the numbers arrive. */
function HomeSkeleton() {
  return (
    <>
      <div className="grid gap-3 lg:grid-cols-[1.75fr_1fr] lg:gap-4"><Skeleton className="h-56" /><Skeleton className="h-56" /></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-20 max-lg:col-span-2 lg:h-24" /></div>
      <div className="grid gap-3 lg:grid-cols-[1.75fr_1fr] lg:gap-4"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
    </>
  )
}

function HomeBody({ data, onSeen }: { data: HomePayload; onSeen: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const { copy, share } = usePartnerShare(data.code, data.discount)
  const lang = i18n.language
  const suspended = data.state === 'suspended'
  const showLevel = !suspended && data.tabs.levels && data.level.enabled && Boolean(data.level.current)
  const showChallenges = !suspended && data.tabs.challenges && data.challenges.length > 0
  const nextGoal = showLevel ? data.level.next?.minMonthlySales ?? null : null

  return (
    <>
      {data.flags.levelWarning && data.level.warning && showLevel ? (
        <Banner
          tone="wa"
          icon={TrendingDown}
          title={t('pHome.warnTitle', { date: dayLabel(data.level.warning.deadline, lang) })}
          actions={<PButton kind="w" icon={Share2} onClick={() => void share()}>{t('dash.shareCode')}</PButton>}
        >
          {t('pHome.warnText', {
            missing: egp(t, data.level.warning.missing),
            date: dayLabel(data.level.warning.deadline, lang),
            rate: data.level.warning.rateAfter,
            tier: tierName(data.level.current, lang),
          })}
        </Banner>
      ) : null}
      {data.flags.personalRate && !suspended ? (
        <Banner tone="ok" icon={Percent} title={t('pHome.personalTitle', { rate: data.rate.total, base: data.rate.levelRate ?? shellBase(data) })}>
          {t('pHome.personalText')}
        </Banner>
      ) : null}

      {!suspended && data.banner?.kind === 'gift' ? <GiftBanner banner={data.banner} /> : null}
      {!suspended && data.todo?.length ? <TodoCard items={data.todo} /> : null}

      {suspended ? <SuspendedHome data={data} /> : data.flags.noSales ? (
        <FirstDay data={data} showChallenges={showChallenges} />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-[1.75fr_1fr] lg:gap-4">
            <BalanceCard data={data} />
            <CodeTicket data={data} onCopy={() => void copy()} onShare={() => void share()} />
          </div>
          <Kpis data={data} />
          {/* Two separate columns, so a short card never stretches to match a long one. */}
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[1.75fr_1fr] lg:items-start lg:gap-4">
            <div className="flex min-w-0 flex-col gap-3 max-lg:contents lg:gap-4">
            <Panel className="max-lg:order-2" title={t('pHome.monthByMonth')} side={<span className="pp-m pp-s">{t('pHome.inEgp')}</span>}>
              <MonthChart months={data.months} goal={nextGoal} goalLabel={data.level.next ? `${tierName(data.level.next, lang)} ${egp(t, data.level.next.minMonthlySales)}` : undefined} />
            </Panel>
            <div className="min-w-0 max-lg:order-3"><OrdersCard orders={data.recentOrders} /></div>
            </div>
            <div className="flex min-w-0 flex-col gap-3 max-lg:order-1 lg:gap-4">
              {showLevel ? <LevelCard data={data} /> : <RateCard data={data} />}
              {showChallenges ? <ChallengesCard challenges={data.challenges} /> : null}
            </div>
          </div>
        </>
      )}

      {data.levelUp ? <LevelUpDialog data={data} onSeen={onSeen} /> : null}
    </>
  )
}

const shellBase = (data: HomePayload) => data.rate.base

/** The money first: what can be taken out now, and the button that does it. */
function BalanceCard({ data, stopped }: { data: HomePayload; stopped?: boolean }) {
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

function Kpis({ data }: { data: HomePayload }) {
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
function CodeTicket({ data, onCopy, onShare }: { data: HomePayload; onCopy: () => void; onShare: () => void }) {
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

function FirstDay({ data, showChallenges }: { data: HomePayload; showChallenges: boolean }) {
  const { t } = useTranslation('hub')
  const { copy, share } = usePartnerShare(data.code, data.discount)
  const discount = discountLabel(t, data.discount)
  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.6fr] lg:gap-4">
        <section className="pp-card pp-bal flex flex-col justify-center gap-3 !p-5">
          <Art name="spark" size={130} className="art" />
          <span className="text-[15px] font-semibold">{t('dash.codeLive')}</span>
          <Ticket code={data.code} size="s"><span>{t('dash.buyerGets', { discount })}</span></Ticket>
          <div className="flex gap-2">
            <PButton kind="w" icon={Share2} className="flex-1" onClick={() => void share()}>{t('dash.shareCode')}</PButton>
            <PButton kind="w" icon={Copy} onClick={() => void copy()}>{t('dash.copy')}</PButton>
          </div>
        </section>
        <section className="pp-card">
          <h2 className="pp-h2 mb-1">{t('dash.startHere')}</h2>
          <ul className="pp-lines">
            <IconRow icon={Share2} title={t('dash.firstSend')} text={t('dash.firstSendText', { discount, rate: data.rate.total })}>
              <PButton kind="l" size="sm" onClick={() => void share()}>{t('dash.send')}</PButton>
            </IconRow>
            <IconRow icon={AtSign} title={t('pHome.checkSocial')} text={t('pHome.checkSocialText')}>
              <PLink kind="l" size="sm" to={PARTNERS_ACCOUNT_PATH}>{t('pHome.check')}</PLink>
            </IconRow>
            {data.tabs.campaigns ? (
              <IconRow icon={Megaphone} title={t('pHome.seeCampaigns')} text={t('pHome.seeCampaignsText')}>
                <PLink kind="l" size="sm" to={PARTNERS_CAMPAIGNS_PATH}>{t('pHome.see')}</PLink>
              </IconRow>
            ) : (
              <IconRow icon={Clock} title={t('dash.when')} text={t('dash.whenText', { min: num(data.minWithdrawal) })} />
            )}
          </ul>
        </section>
      </div>
      <div className={showChallenges ? 'grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4' : undefined}>
        <Empty art="bag" title={t('dash.emptyOrders')} text={t('dash.emptyOrdersText')} />
        {showChallenges ? <ChallengesCard challenges={data.challenges} /> : null}
      </div>
    </>
  )
}

function SuspendedHome({ data }: { data: HomePayload }) {
  const { t } = useTranslation('hub')
  return (
    <>
      <BalanceCard data={data} stopped />
      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        <Stat icon={Truck} tone="t-wa" label={t('pHome.onTheWay')} value={egp(t, data.balance.onTheWay)} note={t('pMoney.onwayNote')} />
        <Stat icon={ArrowDownToLine} tone="t-ok" label={t('pMoney.withdrawnBefore')} value={egp(t, data.balance.withdrawn)} note={data.balance.withdrawn ? undefined : t('pMoney.noWithdrawalYet')} />
      </div>
      <OrdersCard orders={data.recentOrders} />
    </>
  )
}

function LevelCard({ data }: { data: HomePayload }) {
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

function RateCard({ data }: { data: HomePayload }) {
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

function LevelUpDialog({ data, onSeen }: { data: HomePayload; onSeen: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const navigate = useNavigate()
  const lang = i18n.language
  const up = data.levelUp!
  async function done(goLevels: boolean) {
    onSeen()
    await markLevelSeen().catch(() => {})
    if (goLevels) navigate(PARTNERS_LEVELS_PATH)
  }
  const perks = [
    t('pHome.upPerk1', { rate: up.to.commissionRate }),
    ...(up.keptUntil ? [t('pHome.upPerk2', { date: dayLabel(up.keptUntil, lang) })] : []),
  ]
  return (
    <PDialog
      title={t('pHome.upTitle', { tier: tierName(up.to, lang) })}
      lead={t('pHome.upLead')}
      onClose={() => void done(false)}
      footer={
        <>
          <PButton className="flex-1" onClick={() => void done(false)}>{t('pHome.upOk')}</PButton>
          <PButton kind="l" className="flex-1" onClick={() => void done(true)}>{t('pHome.upAll')}</PButton>
        </>
      }
    >
      <div className="mb-4 flex justify-center"><span className="pp-ic big !bg-[var(--pp-brand)] !text-white"><ArrowUp size={34} strokeWidth={2} aria-hidden /></span></div>
      <div className="flex items-center gap-2.5">
        <LevelBox label={t('pHome.upWas')} name={tierName(up.from, lang)} rate={up.from.commissionRate} />
        <ArrowLeft size={20} aria-hidden className="flex-none ltr:-scale-x-100" />
        <LevelBox label={t('pHome.upNow')} name={tierName(up.to, lang)} rate={up.to.commissionRate} on />
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {perks.map((x) => <li key={x} className="flex gap-2"><Check size={17} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 flex-none" />{x}</li>)}
      </ul>
      <p className="pp-m pp-s mt-2.5">{t('pHome.upOld')}</p>
    </PDialog>
  )
}

function LevelBox({ label, name, rate, on }: { label: string; name: string; rate: number; on?: boolean }) {
  return (
    <div className={`flex-1 rounded-[14px] p-3 text-center ${on ? 'bg-[var(--pp-tint2)]' : 'bg-[var(--pp-tint)]'}`}>
      <div className="pp-m text-xs">{label}</div>
      <div className="text-base font-semibold">{name}</div>
      <div className={`text-[22px] font-semibold ${on ? 'text-[var(--pp-link)]' : 'text-[var(--pp-mute)]'}`} dir="ltr">{rate}%</div>
    </div>
  )
}

