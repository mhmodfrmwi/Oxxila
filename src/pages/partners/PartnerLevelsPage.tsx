// Levels: where the partner stands, what is next, and every tier.
import { Check, Layers, TrendingDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getPartnerLevels } from '../../api/partnerDash'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Banner, Empty, Meter, PButton, Skeleton, Tag } from '../../components/partners/ui'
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
      {data ? (data.enabled && data.tiers.length ? <LevelsBody data={data} /> : <Empty icon={Layers} title={t('pLevels.offTitle')} text={t('pLevels.offText')} />) : null}
    </DashPage>
  )
}

function LevelsBody({ data }: { data: LevelsPayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const tiers = sortTiers(data.tiers)
  const { current, next, progress } = data
  const warn = data.warning
  return (
    <>
      {warn ? (
        <Banner tone="wa" icon={TrendingDown} title={t('pHome.warnTitle', { date: dayLabel(warn.deadline, lang) })}>
          {t('pHome.warnText', { missing: egp(t, warn.missing), date: dayLabel(warn.deadline, lang), rate: warn.rateAfter, tier: tierName(current, lang) })}
        </Banner>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
        <section className="pp-card">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="pp-m pp-s">{t('pLevels.monthSales')}</div>
              <div className="pp-num">{egp(t, data.monthSales)}</div>
            </div>
            <div className="lg:text-end">
              <div className="text-[15px] font-semibold">{next ? t('pHome.missing', { amount: egp(t, next.missing), tier: tierName(next, lang) }) : t('pHome.topLevel')}</div>
              <div className="pp-m pp-s">{t('pLevels.daysLeft', { count: data.daysLeft })}</div>
            </div>
          </div>
          <Meter tall percent={progress?.percent ?? 100} label={t('pLevels.progress')} />
          <div className="mt-2 flex justify-between text-[13px]">
            <span className="pp-m">{tierName(current, lang)}</span>
            {next ? <b>{egp(t, next.minMonthlySales)} · {tierName(next, lang)}</b> : null}
          </div>
          {data.keptUntil ? <p className="pp-m pp-s mt-3 border-t border-[var(--pp-line)] pt-3">{t('pHome.keptUntil', { date: dayLabel(data.keptUntil, lang) })}</p> : null}
          {data.personalRate ? <p className="pp-m pp-s mt-1">{t('pLevels.personal', { rate: data.personalRate })}</p> : null}
        </section>
        <Panel title={t('pLevels.howTitle')}>
          <ul className="flex flex-col gap-2">
            {[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><Check size={16} strokeWidth={2.4} aria-hidden className="mt-1 flex-none text-[var(--pp-brand)]" />{t(`pLevels.how${n}`)}</li>)}
          </ul>
        </Panel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {tiers.map((tier, i) => <TierCard key={tier.key} tier={tier} first={i === 0} you={tier.key === current?.key} up={tier.key === next?.key} />)}
      </div>
    </>
  )
}

function TierCard({ tier, first, you, up }: { tier: LevelTier; first: boolean; you: boolean; up: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  return (
    <section className={cn('pp-card', you && 'shadow-[inset_0_0_0_2px_#6c55f2]')} aria-current={you ? 'true' : undefined}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="pp-h2">{tierName(tier, lang)}</h2>
        {you ? <Tag>{t('pLevels.you')}</Tag> : up ? <Tag tone="gr">{t('pLevels.next')}</Tag> : null}
      </div>
      <div className="mt-2 mb-0.5 flex items-baseline gap-1.5">
        <span className="text-[32px] leading-tight font-semibold text-[#4b36c6]" dir="ltr">{tier.commissionRate}%</span>
        <span className="pp-m">{t('pLevels.commission')}</span>
      </div>
      <div className="pp-m pp-s">{first ? t('pLevels.fromFirst') : t('pLevels.fromAmount', { amount: egp(t, tier.minMonthlySales) })}</div>
      <p className="pp-m pp-s mt-3.5 border-t border-[var(--pp-line)] pt-3">{t('pLevels.buyerGets', { discount: tier.customerDiscount })}</p>
    </section>
  )
}
