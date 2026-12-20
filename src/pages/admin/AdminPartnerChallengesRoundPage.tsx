// src/pages/admin/AdminPartnerChallengesRoundPage.tsx — one finished round: numbers and the final ranking.
import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getChallengeRound } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ExcelButton, PeriodPill, RewardsFacts, StatsGrid } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { RankTable, TopThree } from '../../components/admin/partners/challenges/RankTable'
import { ErrorBlock, LoadingBlock, PartnerLink, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH } from '../../config/routes'

export function AdminPartnerChallengesRoundPage() {
  const { id = '' } = useParams()
  const { t, name, unit, reward } = useChLabels()
  const roundLabel = useRoundLabel()
  const { data, error, reload } = useApi((signal) => getChallengeRound(id, { signal }), [id])

  if (error && !data) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!data) return <LoadingBlock />
  const d = data
  const metric = d.challenge.metric

  return (
    <div className="flex flex-col gap-5">
      <Link to={ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH} className="inline-flex items-center gap-1.5 self-start text-sm text-primary-text/60 hover:text-accent">
        <ArrowRight size={14} className="ltr:rotate-180" aria-hidden />
        {t('ch.rounds.back')}
      </Link>
      <AdminPageHeader
        title={`${name(d.challenge)} · ${roundLabel(d.challenge.period, d.start, d.end)}`}
        subtitle={t('ch.round.subtitle', { joined: d.stats.joined, reached: d.stats.reached })}
        actions={<ExcelButton id={d._id} />}
      />

      <SectionCard
        title={<span className="flex flex-wrap items-center gap-2">{t('ch.round.numbers')} <PeriodPill period={d.challenge.period} /></span>}
        subtitle={d.levels.map((l) => `${unit(metric, l.target)} ← ${reward(l)}`).join(' · ')}
      >
        <StatsGrid stats={d.stats} />
      </SectionCard>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <SectionCard title={t('ch.round.final')} subtitle={t('ch.round.finalHelp')}>
          {d.ranking.length === 0 ? (
            <EmptyState bare compact title={t('ch.round.noRanking')} />
          ) : (
            <>
              <TopThree rows={d.ranking.slice(0, 3)} metric={metric} levels={d.levels.length} />
              <RankTable rows={d.ranking} metric={metric} levels={d.levels.length} showLast={false} />
            </>
          )}
        </SectionCard>
        <div className="flex flex-col gap-5">
          <SectionCard title={t('ch.rewards.title')} subtitle={t('ch.round.rewardsHelp')}>
            <RewardsFacts rewards={d.rewards} className="sm:grid-cols-2 xl:grid-cols-2" />
          </SectionCard>
          {d.first && (
            <SectionCard title={t('ch.rounds.first')}>
              <div className="flex flex-col gap-0.5">
                <PartnerLink id={d.first.partner} name={d.first.name} />
                <span className="text-xs text-primary-text/55 tabular-nums">{unit(metric, d.first.value)}</span>
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  )
}
