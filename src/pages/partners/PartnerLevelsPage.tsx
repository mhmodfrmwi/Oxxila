// Levels: where the partner stands, what is next, and every tier.
import { Award, Check, Crown, Gem, Sprout, TrendingDown, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getPartnerLevels } from '../../api/partnerDash'
import { Art } from '../../components/partners/art'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Banner, Empty, PButton, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { cn } from '../../lib/cn'
import type { LevelsPayload, LevelTier } from '../../types/partnerDash'
import { dayLabel, egp, sortTiers, tierName } from '../../utils/partnerDash'

export function PartnerLevelsPage() {
  const { t } = useTranslation('hub')
  const { data, failed, reload } = useLoad(getPartnerLevels)
  return (
    <DashPage title={t('dash.levels')} sub={t('pLevels.sub')}>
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
  const at = tiers.findIndex((x) => x.key === current?.key)
  return (
    <>
      {warn ? (
        <Banner tone="wa" icon={TrendingDown} title={t('pHome.warnTitle', { date: dayLabel(warn.deadline, lang) })}>
          {t('pHome.warnText', { missing: egp(t, warn.missing), date: dayLabel(warn.deadline, lang), rate: warn.rateAfter, tier: tierName(current, lang) })}
        </Banner>
      ) : null}
      <section className="pp-card pp-bal !p-5 lg:!p-6">
        <Art name="levels" size={150} className="art mid" />
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <div className="text-[13.5px] text-white/90">{t('pLevels.you')}</div>
            <div className="pp-bal-v">{tierName(current, lang)} · <bdi dir="ltr">{data.rate.total}%</bdi></div>
            <div className="text-[13px] text-white/90">{next ? t('pHome.missing', { amount: egp(t, next.missing), tier: tierName(next, lang) }) : t('pHome.topLevel')}</div>
          </div>
          <div className="text-[13px] text-white/90 lg:text-end">
            <div>{t('pLevels.monthSales')}</div>
            <b className="text-[20px] font-semibold text-white">{egp(t, data.monthSales)}</b>
            <div>{t('pLevels.daysLeft', { count: data.daysLeft })}</div>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label={t('pLevels.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress?.percent ?? 100)}>
          <div className="h-full rounded-full bg-white" style={{ width: `${progress?.percent ?? 100}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-[13px] text-white/90">
          <span>{data.keptUntil ? t('pHome.keptUntil', { date: dayLabel(data.keptUntil, lang) }) : tierName(current, lang)}</span>
          {next ? <b className="text-white">{egp(t, next.minMonthlySales)} · {tierName(next, lang)}</b> : null}
        </div>
        {data.personalRate ? <p className="mt-2 text-[13px] text-white/90">{t('pLevels.personal', { rate: data.personalRate })}</p> : null}
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tiers.map((tier, i) => <TierCard key={tier.key} tier={tier} index={i} reached={i < at} you={tier.key === current?.key} up={tier.key === next?.key} />)}
      </div>
      <Panel title={t('pLevels.howTitle')}>
        <ul className="grid gap-x-8 gap-y-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><Check size={16} strokeWidth={2.4} aria-hidden className="mt-1 flex-none text-[var(--pp-link)]" />{t(`pLevels.how${n}`)}</li>)}
        </ul>
      </Panel>
    </>
  )
}

/** Each step has its own icon and colour, lowest to highest. */
const TIER_LOOK: [LucideIcon, string][] = [[Sprout, 't-ok'], [Award, 't-gr'], [Crown, 't-wa'], [Gem, 't-v']]

function TierCard({ tier, index, reached, you, up }: { tier: LevelTier; index: number; reached: boolean; you: boolean; up: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const [Icon, tone] = TIER_LOOK[Math.min(index, TIER_LOOK.length - 1)]
  return (
    <section className={cn('pp-cc', tone, you && 'shadow-[inset_0_0_0_2px_var(--t-fill)]')} aria-current={you ? 'true' : undefined}>
      <div className="flex items-center gap-2.5 bg-[var(--t-bg)] px-3.5 py-3 lg:px-4">
        <span className="pp-ti !bg-[var(--pp-card)]"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
        <h2 className="pp-h2 min-w-0 flex-1 truncate">{tierName(tier, lang)}</h2>
        {reached ? <Check size={18} strokeWidth={2.6} aria-hidden className="flex-none text-[var(--t)]" /> : null}
        {you || up ? <span className="pp-tag !bg-[var(--pp-card)] !text-[var(--t)] max-lg:hidden">{t(you ? 'pLevels.you' : 'pLevels.next')}</span> : null}
      </div>
      <div className="px-3.5 pt-3 pb-4 lg:px-4">
        {you || up ? <span className="pp-s font-semibold text-[var(--t)] lg:hidden">{t(you ? 'pLevels.you' : 'pLevels.next')}</span> : null}
        <div className="flex items-baseline gap-1.5">
          <span className="text-[30px] leading-tight font-semibold" dir="ltr">{tier.commissionRate}%</span>
          <span className="pp-m">{t('pLevels.commission')}</span>
        </div>
        <div className="pp-m pp-s">{index === 0 ? t('pLevels.fromFirst') : t('pLevels.fromAmount', { amount: egp(t, tier.minMonthlySales) })}</div>
        <p className="pp-m pp-s mt-3 border-t border-[var(--pp-line)] pt-3">{t('pLevels.buyerGets', { discount: tier.customerDiscount })}</p>
      </div>
    </section>
  )
}
