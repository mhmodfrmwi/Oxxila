// src/pages/admin/AdminPartnerChallengesRoundPage.tsx — the result of one finished round: who took part, what they got, and who didn't.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getChallengeRound } from '../../api/partnerAdmin'
import { ChallengePartner } from '../../components/admin/partners/challenges/ChallengePartner'
import { GoalChips } from '../../components/admin/partners/challenges/GoalChips'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { ExcelButton } from '../../components/admin/partners/challenges/shared'
import { useChPeople } from '../../components/admin/partners/challenges/usePeople'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useOpenPartner } from '../../components/admin/partners/people/hooks'
import { IdleList } from '../../components/admin/partners/people/IdleList'
import { RankList } from '../../components/admin/partners/people/RankList'
import { NumberTiles } from '../../components/admin/partners/people/shared'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGES_PATH, adminChallengePath, adminChallengeRoundPath } from '../../config/routes'

export function AdminPartnerChallengesRoundPage() {
  const { id = '' } = useParams()
  // Keyed, so one round's rows never show while the next one loads.
  return <Round key={id} id={id} />
}

function Round({ id }: { id: string }) {
  const { t, name, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const { inRound, idle, earned } = useChPeople()
  const panel = useOpenPartner()
  const { data: d, error, reload } = useApi((signal) => getChallengeRound(id, { signal }), [id])
  if (!d) return error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />

  const c = d.challenge
  const label = roundLabel(c.period, d.start, d.end)
  const row = d.ranking.find((r) => r.partner === panel.shown)
  const known = row ?? d.idle.find((r) => r.partner === panel.shown)
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('ch.round.title', { d: label })}
        subtitle={`${name(c)} · ${t(`ch.period.${c.period}`)}`}
        crumbs={[
          { label: t('ch.page.title'), to: ADMIN_PARTNER_CHALLENGES_PATH },
          { label: name(c), to: adminChallengePath(c._id, 'past') },
        ]}
        actions={
          <>
            {d.previous && <Link to={adminChallengeRoundPath(d.previous)} className={adminButtonClasses({ variant: 'secondary' })}><ChevronRight size={15} className="ltr:rotate-180" aria-hidden /> {t('ch.round.previous')}</Link>}
            {d.next && <Link to={adminChallengeRoundPath(d.next)} className={adminButtonClasses({ variant: 'secondary' })}>{t('ch.round.next')} <ChevronLeft size={15} className="ltr:rotate-180" aria-hidden /></Link>}
            <ExcelButton id={d._id} />
          </>
        }
      />
      <GoalChips metric={c.metric} levels={d.levels} />
      <NumberTiles
        tiles={[
          { label: t('ch.round.joined'), value: num(d.stats.joined) },
          { label: t('ch.live.reached'), value: num(d.stats.reached), tone: d.stats.reached ? 'success' : undefined },
          { label: t('ch.round.didNotJoin'), value: num(d.stats.notStarted) },
          { label: t('ch.round.rewards'), value: <span className="text-lg sm:text-xl">{earned(d.rewards) || (d.rewards.winners ? t('ch.manage.partners', { count: d.rewards.winners, n: num(d.rewards.winners) }) : t('ch.people.nothing'))}</span> },
        ]}
      />
      <SectionCard title={t('ch.page.ranking')} subtitle={t('ch.page.rankingHelp')}>
        {d.ranking.length === 0 ? <EmptyState bare compact title={t('ch.round.noRanking')} /> : <RankList items={d.ranking.map((r) => inRound(r, c.metric, d.levels, false))} onOpen={panel.open} />}
      </SectionCard>
      <IdleList title={t('ch.round.didNotJoin')} note={d.idleExact ? undefined : t('ch.round.notExact')} items={d.idle.map(idle)} allDone={t('ch.round.allJoined')} onOpen={panel.open} />
      <ChallengePartner challenge={c} open={panel.isOpen} partner={panel.shown} name={known?.name ?? ''} row={row} round={label} live={false} onClose={panel.close} />
    </div>
  )
}
