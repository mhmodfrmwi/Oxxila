// The partner's home: code, money on the way, the month, the level and the last orders.
import { ArrowDownToLine, AtSign, BookOpen, ChevronLeft, Clock, Megaphone, Pin, Percent, Share2, TrendingDown, Truck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerHome } from '../../api/partnerDash'
import { DashPage } from '../../components/partners/DashShell'
import { MonthChart, Panel, Stat } from '../../components/partners/dashParts'
import { LevelUpDialog } from '../../components/partners/home/LevelUpDialog'
import { BalanceCard, Kpis, CodeTicket, LevelCard, MonthTotal, MoneyHero, RateCard, ChallengesCard, OrdersCard, ShareKitCard } from '../../components/partners/home/cards'
import { Link } from 'react-router-dom'
import { GiftBanner, TodoCard } from '../../components/partners/homeWork'
import { usePartner } from '../../components/partners/partnerContext'
import { PButton, PLink, Banner, Empty, IconRow, Skeleton, SoftIcon } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_KNOWLEDGE_PATH, PARTNERS_MESSAGES_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import type { HomePayload } from '../../types/partnerDash'
import { dayLabel, egp, num, tierName } from '../../utils/partnerDash'
import { discountLabel, firstName, formatDay } from '../../utils/partnerHub'

export function PartnerHomePage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, reload, setData } = useLoad(getPartnerHome, [], 'home')
  const [today] = useState(() => new Date())
  const page = (children: React.ReactNode) => (
    <DashPage how="start"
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
      <Skeleton className="h-28" />
      <Skeleton className="h-52" />
      <Skeleton className="h-26" />
      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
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
  const { shell } = usePartner()
  const pinned = shell.importantMessage ?? data.importantMessage ?? null

  return (
    <>
      {pinned ? (
        <Link to={`${PARTNERS_MESSAGES_PATH}/${pinned._id}`} className="pp-bn pp-plain no-underline">
          <Pin size={20} strokeWidth={1.7} aria-hidden className="pp-bn-i" />
          <span className="min-w-0 flex-[1_1_220px] font-semibold">{t('pMsg.banner', { title: pinned.title })}</span>
          <span className="text-[13px] font-semibold text-[var(--pp-link)]">{t('pMsg.read')}</span>
        </Link>
      ) : null}
      {!suspended && data.todo?.length ? <TodoCard items={data.todo} /> : null}
      {data.flags.levelWarning && data.level.warning && showLevel ? (
        <Banner
          tone="wa"
          icon={TrendingDown}
          title={t('pHome.warnTitle', { date: dayLabel(data.level.warning.deadline, lang) })}
          actions={<PButton kind="w" icon={Share2} onClick={() => void share()}>{t('dash.shareCode')}</PButton>}
        >
          {t(data.level.warning.rateAfter < data.rate.base ? 'pHome.warnText' : 'pHome.warnTextSame', {
            missing: egp(t, data.level.warning.missing),
            date: dayLabel(data.level.warning.deadline, lang),
            rate: data.level.warning.rateAfter,
            tier: tierName(data.level.current, lang),
          })}
        </Banner>
      ) : null}
      {data.flags.personalRate && !suspended ? (
        <Banner tone="ok" icon={Percent} title={t('pHome.personalTitle', { rate: data.rate.base, base: data.rate.normal })}>
          {t(data.rate.plan === 'bonus' && data.level.enabled ? 'pHome.bonusText' : 'pHome.personalText', { bonus: data.rate.bonus })}
        </Banner>
      ) : null}

      {!suspended && data.banner?.kind === 'gift' ? <GiftBanner banner={data.banner} /> : null}

      {suspended ? <SuspendedHome data={data} /> : data.flags.noSales ? (
        <FirstDay data={data} showChallenges={showChallenges} />
      ) : (
        <>
          {/* On desktop the code lives in the sidebar pass, so the balance takes the whole row. */}
          <div className="grid gap-3 lg:gap-4">
            <MoneyHero data={data} />
            <div className="lg:hidden"><CodeTicket data={data} onCopy={() => void copy()} onShare={() => void share()} /></div>
          </div>
          <Kpis data={data} />
          <KnowledgeCard />
          {/* Two separate columns, so a short card never stretches to match a long one. On phones: level and
              challenges first, then the chart and the orders, the share links last. */}
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[1.6fr_1fr] lg:items-start lg:gap-4">
            <div className="flex min-w-0 flex-col gap-3 max-lg:contents lg:gap-4">
              <Panel className="max-lg:order-2" title={t('pHome.monthByMonth')} side={<MonthTotal data={data} />}>
                <MonthChart months={data.months} goal={nextGoal} goalLabel={data.level.next ? `${tierName(data.level.next, lang)} ${egp(t, data.level.next.minMonthlySales)}` : undefined} />
              </Panel>
              <div className="min-w-0 max-lg:order-3"><OrdersCard orders={data.recentOrders} /></div>
            </div>
            <div className="flex min-w-0 flex-col gap-3 max-lg:contents lg:gap-4">
              <div className="min-w-0 max-lg:order-1">{showLevel ? <LevelCard data={data} /> : <RateCard data={data} />}</div>
              {showChallenges ? <div className="min-w-0 max-lg:order-1"><ChallengesCard challenges={data.challenges} /></div> : null}
              <div className="min-w-0 max-lg:order-4"><ShareKitCard data={data} /></div>
            </div>
          </div>
        </>
      )}

      {data.levelUp ? <LevelUpDialog data={data} onSeen={onSeen} /> : null}
    </>
  )
}

/** On phones the bottom bar has no room for the knowledge center, so it is one tap from here. */
function KnowledgeCard() {
  const { t } = useTranslation('hub')
  return (
    <Link to={PARTNERS_KNOWLEDGE_PATH} data-pt="nav-knowledge" className="pp-card pp-plain flex items-center gap-3 no-underline lg:hidden">
      <SoftIcon icon={BookOpen} on size={42} />
      <span className="min-w-0 flex-1"><b className="block font-semibold">{t('dash.knowledge')}</b><span className="pp-m pp-s">{t('know.homeCard')}</span></span>
      <ChevronLeft size={17} aria-hidden className="pp-m ltr:-scale-x-100" />
    </Link>
  )
}

function FirstDay({ data, showChallenges }: { data: HomePayload; showChallenges: boolean }) {
  const { t } = useTranslation('hub')
  const { copy, share } = usePartnerShare(data.code, data.discount)
  const discount = discountLabel(t, data.discount)
  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.4fr] lg:gap-4">
        <CodeTicket data={data} onCopy={() => void copy()} onShare={() => void share()} />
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
      <KnowledgeCard />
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
        <Stat icon={Truck} label={t('pHome.onTheWay')} value={egp(t, data.balance.onTheWay)} note={t('pMoney.onwayNote')} />
        <Stat icon={ArrowDownToLine} label={t('pMoney.withdrawnBefore')} value={egp(t, data.balance.withdrawn)} note={data.balance.withdrawn ? undefined : t('pMoney.noWithdrawalYet')} />
      </div>
      <OrdersCard orders={data.recentOrders} />
    </>
  )
}
