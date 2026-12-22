// Levels: where the partner stands, what is next, and every tier.
import { Check, TrendingDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getPartnerLevels } from '../../api/partnerDash'
import { Panel, TierIcon } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { Banner, Empty, PButton, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { cn } from '../../lib/cn'
import type { LevelsPayload, LevelTier } from '../../types/partnerDash'
import { dayLabel, egp, lastDayLabel, sortTiers, tierName } from '../../utils/partnerDash'

export function PartnerLevelsPage() {
  const { t } = useTranslation('hub')
  const { data, failed, reload } = useLoad(getPartnerLevels, [], 'levels')
  return (
    <DashPage title={t('dash.levels')} how="levels" sub={t('pLevels.sub')}>
      {failed && !data ? <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div> : null}
      {!data && !failed ? <><Skeleton className="h-36" /><Skeleton className="h-64" /></> : null}
      {data ? (data.enabled && data.tiers.length ? <LevelsBody data={data} /> : <Empty art="levels" title={t('pLevels.offTitle')} text={t('pLevels.offText')} />) : null}
    </DashPage>
  )
}

function LevelsBody({ data }: { data: LevelsPayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const tiers = sortTiers(data.tiers)
  const { current, next, progress } = data
  const warn = data.warning
  const { mode, bonus, rate } = data.plan
  // No line when the level alone sets the rate.
  const ownPlan = mode === 'bonus' && bonus ? 'bonus' : mode === 'fixed' ? 'fixed' : !mode && rate ? 'personal' : null
  const at = tiers.findIndex((x) => x.key === current?.key)
  return (
    <>
      {warn ? (
        <Banner tone="wa" icon={TrendingDown} title={t('pHome.warnTitle', { date: dayLabel(warn.deadline, lang) })}>
          {t(warn.rateAfter < data.rate.base ? 'pHome.warnText' : 'pHome.warnTextSame', { missing: egp(t, warn.missing), date: dayLabel(warn.deadline, lang), rate: warn.rateAfter, tier: tierName(current, lang) })}
        </Banner>
      ) : null}
      <section data-pt="levels-now" className="pp-card pp-bal !p-5 lg:!p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div className="flex items-center gap-4">
          <TierIcon tierKey={current?.key} index={Math.max(at, 0)} size={64} className="!bg-white shadow-lg" />
          <div>
            <div className="ph-line text-[13.5px] text-[var(--pp-body)]">{t('pLevels.you')}<Hint topic="levels" step="keep" about={t('pLevels.you')} /></div>
            <div className="pp-bal-v">{tierName(current, lang)} · <bdi dir="ltr">{data.rate.total}%</bdi></div>
            <div className="text-[13px] text-[var(--pp-body)]">{next ? t('pHome.missing', { amount: egp(t, next.missing), tier: tierName(next, lang) }) : t('pHome.topLevel')}</div>
          </div>
          </div>
          <div className="text-[13px] text-[var(--pp-body)] lg:text-end">
            <div className="ph-line flex lg:justify-end">{t('pLevels.monthSales')}<Hint topic="levels" step="sales" about={t('pLevels.monthSales')} /></div>
            <b className="text-[20px] font-semibold">{egp(t, data.monthSales)}</b>
            <div>{t('pLevels.daysLeft', { count: data.daysLeft })}</div>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label={t('pLevels.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress?.percent ?? 100)}>
          <div className="h-full rounded-full bg-white" style={{ width: `${progress?.percent ?? 100}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-[13px] text-[var(--pp-body)]">
          <span>{data.keptUntil ? t('pHome.keptUntil', { date: lastDayLabel(data.keptUntil, lang) }) : tierName(current, lang)}</span>
          {next ? <b className="font-semibold">{egp(t, next.minMonthlySales)} · {tierName(next, lang)}</b> : null}
        </div>
        {ownPlan ? <p className="mt-2 text-[13px] text-[var(--pp-body)]">{t(`pLevels.${ownPlan}`, { rate: data.plan.rate, bonus: data.plan.bonus })}</p> : null}
      </section>
      <div data-pt="levels-all" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tiers.map((tier, i) => <TierCard key={tier.key} tier={tier} index={i} reached={i < at} you={tier.key === current?.key} up={tier.key === next?.key} />)}
      </div>
      <Panel tour="levels-how" title={t('pLevels.howTitle')}>
        <ul className="grid gap-x-8 gap-y-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><Check size={16} strokeWidth={2.4} aria-hidden className="mt-1 flex-none text-[var(--pp-link)]" />{t(`pLevels.how${n}`)}</li>)}
        </ul>
      </Panel>
    </>
  )
}

function TierCard({ tier, index, reached, you, up }: { tier: LevelTier; index: number; reached: boolean; you: boolean; up: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  return (
    <section
      className={cn('pp-card relative flex flex-col items-center gap-1 !pt-6 text-center', you && '!border-[var(--pp-brand)] shadow-[0_0_0_1px_var(--pp-brand),0_14px_30px_-18px_rgb(108_85_242/0.6)]', reached && 'opacity-80')}
      aria-current={you ? 'true' : undefined}
    >
      {reached ? <span className="absolute top-3 start-3 flex size-6 items-center justify-center rounded-full bg-[var(--pp-ok-bg)] text-[var(--pp-ok)]" title={t('pLevels.passed')}><Check size={14} strokeWidth={2.8} aria-hidden /></span> : null}
      {up ? <span className="pp-tag absolute top-3 end-3 !px-2 !py-0.5 !text-[12px]">{t('pLevels.next')}</span> : null}
      <TierIcon tierKey={tier.key} index={index} size={56} />
      <h2 className="mt-1.5 text-[16px] font-semibold">{tierName(tier, lang)}{you ? <span className="text-[var(--pp-link)]"> · {t('pLevels.youHere')}</span> : null}</h2>
      <div className="text-[30px] leading-tight font-semibold" dir="ltr">{tier.commissionRate}%</div>
      <div className="pp-m pp-s">{index === 0 ? t('pLevels.fromFirst') : t('pLevels.fromAmountMonth', { amount: egp(t, tier.minMonthlySales) })}</div>
      <p className="pp-m pp-s mt-2.5 w-full border-t border-[var(--pp-line)] pt-2.5">{t('pLevels.buyerGets', { discount: tier.customerDiscount })}</p>
    </section>
  )
}
