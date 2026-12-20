// The partner's home: code, money on the way, the month, the level and the last orders.
import { ArrowDownToLine, AtSign, Clock, Copy, Megaphone, Percent, Share2, TrendingDown, Truck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerHome } from '../../api/partnerDash'
import { DashPage } from '../../components/partners/DashShell'
import { Art } from '../../components/partners/art'
import { MonthChart, Panel, Stat } from '../../components/partners/dashParts'
import { LevelUpDialog } from '../../components/partners/home/LevelUpDialog'
import { BalanceCard, Kpis, CodeTicket, LevelCard, RateCard, ChallengesCard, OrdersCard } from '../../components/partners/home/cards'
import { GiftBanner, TodoCard } from '../../components/partners/homeWork'
import { usePartner } from '../../components/partners/partnerContext'
import { PButton, PLink, Banner, Empty, IconRow, Skeleton, Ticket } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH, PARTNERS_CAMPAIGNS_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import type { HomePayload } from '../../types/partnerDash'
import { dayLabel, egp, num, tierName } from '../../utils/partnerDash'
import { discountLabel, firstName, formatDay } from '../../utils/partnerHub'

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
        <Banner tone="ok" icon={Percent} title={t('pHome.personalTitle', { rate: data.rate.total, base: data.rate.levelRate ?? data.rate.base })}>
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
