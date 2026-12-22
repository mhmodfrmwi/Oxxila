// src/pages/admin/AdminPartnerChallengesRoundPage.tsx — one finished round: who reached the goal and what they got, then who didn't.
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getChallengeRound } from '../../api/partnerAdmin'
import { GoalChips } from '../../components/admin/partners/challenges/LiveBoard'
import { RoundGroup } from '../../components/admin/partners/challenges/PastRounds'
import { ExcelButton } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH, ADMIN_PARTNER_MESSAGES_PATH, adminChallengeRoundPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ChRoundRow } from '../../types/partnerAdmin'

export function AdminPartnerChallengesRoundPage() {
  const { id = '' } = useParams()
  // Keyed, so one round's rows never show while the next one loads.
  return <Round key={id} id={id} />
}

function Round({ id }: { id: string }) {
  const { t, name, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const { data: d, error, reload } = useApi((signal) => getChallengeRound(id, { signal }), [id])

  if (!d) return error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />

  const reached = d.ranking.filter((r) => r.status === 'reached')
  const missed = d.ranking.filter((r) => r.status !== 'reached')
  const group = { metric: d.challenge.metric, levels: d.levels }
  const onMessage = can('partners', 'create')
    ? (rows: ChRoundRow[]) => navigate(ADMIN_PARTNER_MESSAGES_PATH, { state: { to: rows.map((r) => ({ _id: r.partner, name: r.name, code: r.code ?? '' })) } })
    : undefined

  return (
    <div className="pa flex flex-col gap-5">
      <Link to={ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH} className="inline-flex items-center gap-1.5 self-start text-sm text-primary-text/70 hover:text-accent">
        <ArrowRight size={14} className="ltr:rotate-180" aria-hidden />
        {t('ch.rounds.back')}
      </Link>
      <AdminPageHeader
        title={name(d.challenge)}
        subtitle={`${t(`ch.period.${d.challenge.period}`)} · ${roundLabel(d.challenge.period, d.start, d.end)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {d.previous && (
              <Link to={adminChallengeRoundPath(d.previous)} className={adminButtonClasses({ variant: 'secondary' })}>
                <ChevronRight size={15} className="ltr:rotate-180" aria-hidden />
                {t('ch.round.previous')}
              </Link>
            )}
            {d.next && (
              <Link to={adminChallengeRoundPath(d.next)} className={adminButtonClasses({ variant: 'secondary' })}>
                {t('ch.round.next')}
                <ChevronLeft size={15} className="ltr:rotate-180" aria-hidden />
              </Link>
            )}
            <ExcelButton id={d._id} />
          </div>
        }
      />

      <SectionCard title={t('ch.round.result', { joined: num(d.stats.joined), eligible: num(d.stats.eligible), reached: num(d.stats.reached) })}>
        <GoalChips {...group} />
        {d.ranking.length === 0 ? (
          <EmptyState bare compact title={t('ch.round.noRanking')} />
        ) : (
          <div className="flex flex-col gap-6 pt-2">
            <RoundGroup title={t('ch.live.reached')} rows={reached} {...group} onMessage={onMessage} />
            <RoundGroup title={t('ch.round.notReached')} rows={missed} {...group} onMessage={onMessage} />
          </div>
        )}
        {d.ranking.length > 0 && d.stats.notStarted > 0 && (
          <p className="border-t border-primary-text/10 pt-3 text-xs text-primary-text/70">
            {t(d.stats.notStarted === 1 ? 'ch.round.idleOne' : 'ch.round.idle', { count: num(d.stats.notStarted) })}
          </p>
        )}
      </SectionCard>
    </div>
  )
}
