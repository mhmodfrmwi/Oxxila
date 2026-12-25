// src/pages/admin/AdminPartnerChallengePage.tsx — one challenge: its round of now, its past results, and its best partners.
import { Check, Pencil, TriangleAlert, Trophy, Undo2 } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getChallenge } from '../../api/partnerAdmin'
import { ChallengePartner } from '../../components/admin/partners/challenges/ChallengePartner'
import { GoalChips } from '../../components/admin/partners/challenges/GoalChips'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { PastRounds } from '../../components/admin/partners/challenges/PastRounds'
import { TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useChallengeActions } from '../../components/admin/partners/challenges/useChallengeActions'
import { useChPeople } from '../../components/admin/partners/challenges/usePeople'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard, StatusBadge, type StatusTone } from '../../components/admin/partners/hub/kit'
import { useOpenPartner } from '../../components/admin/partners/people/hooks'
import { IdleList } from '../../components/admin/partners/people/IdleList'
import { RankList } from '../../components/admin/partners/people/RankList'
import { NumberTiles, PageSwitch } from '../../components/admin/partners/people/shared'
import { MoreMenu } from '../../components/admin/partners/work/CampaignTop'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGES_PATH, adminChallengePath } from '../../config/routes'
import type { ChDetail, ChStatus } from '../../types/partnerAdmin'

const TABS = ['now', 'past', 'best'] as const
type Tab = (typeof TABS)[number]
const TONE: Record<ChStatus, StatusTone> = { waiting: 'warn', running: 'ok', upcoming: 'info', paused: 'neutral', ended: 'neutral' }

export function AdminPartnerChallengePage() {
  const { id = '' } = useParams()
  // Keyed, so one challenge's rows never show under another's name.
  return <Challenge key={id} id={id} />
}

function Challenge({ id }: { id: string }) {
  const { t, name, num } = useChLabels()
  const navigate = useNavigate()
  const roundLabel = useRoundLabel()
  const [params] = useSearchParams()
  const { data: d, error, reload } = useApi((signal) => getChallenge(id, { signal }), [id])
  const act = useChallengeActions({ activePartners: d?.activePartners, onChanged: reload, onRemoved: () => void navigate(ADMIN_PARTNER_CHALLENGES_PATH) })
  const panel = useOpenPartner()

  // The ranking follows orders as they come in.
  useEffect(() => {
    const timer = window.setInterval(reload, 60000)
    return () => window.clearInterval(timer)
  }, [reload])

  if (!d) return error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />

  const c = d.challenge
  const tabs: Tab[] = c.removed ? ['past', 'best'] : [...TABS]
  const tab = tabs.find((x) => x === params.get('tab')) ?? tabs[0]
  const menu = act.items(c).filter((x) => x.key !== 'edit')
  const row = d.rows.find((r) => r.partner === panel.shown)
  const known = row ?? d.idle.find((r) => r.partner === panel.shown) ?? d.leaders.find((r) => r.partner === panel.shown)

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={name(c)}
        subtitle={t(c.removed ? 'ch.page.removedHelp' : `ch.periodHelp.${c.period}`)}
        crumbs={[{ label: t('ch.page.title'), to: ADMIN_PARTNER_CHALLENGES_PATH }]}
        actions={
          !c.removed && (
            <>
              {act.canUpdate && <AdminButton variant="secondary" onClick={() => act.edit(c)}><Pencil size={15} aria-hidden /> {t('ch.manage.edit')}</AdminButton>}
              <MoreMenu items={menu} busy={act.busy !== null} label={t('ch.manage.actionsFor', { name: name(c) })} />
            </>
          )
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={TONE[c.status]}>{t(c.removed ? 'ch.page.archived' : `ch.status.${c.status}`)}</StatusBadge>
        <GoalChips metric={c.metric} levels={c.levels} />
      </div>

      {(c.status === 'waiting' || c.approval?.state === 'returned' || c.spent) && !c.removed && (
        <div className="flex flex-col gap-3 rounded-2xl border border-support-warning/35 bg-support-warning/[0.08] px-4 py-3 text-sm text-primary-text sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5">
            <TriangleAlert size={17} aria-hidden className="mt-0.5 shrink-0 text-support-warning" />
            <span>{c.status === 'waiting' ? t(act.canApprove ? 'ch.page.waitingYou' : 'ch.page.waiting') : c.approval?.state === 'returned' ? `${t('work.approval.returned')} ${c.approval.note ?? ''}` : t('ch.page.spent')}</span>
          </p>
          {c.status === 'waiting' && act.canApprove && (
            <span className="flex shrink-0 gap-2">
              <AdminButton size="sm" loading={act.busy !== null} onClick={() => act.approve(c)}><Check size={14} aria-hidden /> {t('ch.manage.approve')}</AdminButton>
              <AdminButton size="sm" variant="secondary" onClick={() => menu.find((x) => x.key === 'return')?.run()}><Undo2 size={14} aria-hidden /> {t('ch.manage.return')}</AdminButton>
            </span>
          )}
        </div>
      )}

      <PageSwitch label={name(c)} items={tabs.map((x) => ({ to: adminChallengePath(id, x === tabs[0] ? undefined : x), label: t(x === 'now' ? `ch.page.now.${c.period}` : `ch.page.${x}`), on: x === tab }))} />

      {tab === 'now' && <Now d={d} onOpen={panel.open} />}
      {tab === 'past' && <PastRounds challenge={id} />}
      {tab === 'best' && (
        <SectionCard title={t('ch.page.best')} subtitle={t('ch.page.bestHelp', { count: d.rounds, n: num(d.rounds) })}>
          {d.leaders.length === 0 ? <EmptyState bare compact title={t('ch.page.noBest')} /> : <Best d={d} onOpen={panel.open} />}
        </SectionCard>
      )}

      <ChallengePartner challenge={c} open={panel.isOpen} partner={panel.shown} name={known?.name ?? ''} row={row} round={c.round ? roundLabel(c.period, c.round.start, c.round.end) : undefined} live onClose={panel.close} />
      {act.dialogs}
    </div>
  )
}

function Best({ d, onOpen }: { d: ChDetail; onOpen: (id: string) => void }) {
  const { leader } = useChPeople()
  return <RankList items={d.leaders.map(leader)} onOpen={onOpen} />
}

/** The round of now. Nobody started: who could is what matters, so they come first. */
function Now({ d, onOpen }: { d: ChDetail; onOpen: (id: string) => void }) {
  const { t, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const { inRound, idle } = useChPeople()
  const c = d.challenge
  if (c.stats.eligible === 0) return <SectionCard><EmptyState bare icon={<Trophy size={22} aria-hidden />} title={t('ch.live.noPartners')} /></SectionCard>
  const reached = d.rows.filter((r) => r.status === 'reached').length
  return (
    <>
      <NumberTiles
        tiles={[
          { label: t('ch.live.reached'), value: num(reached), tone: reached ? 'success' : undefined },
          { label: t('ch.live.onTheWay'), value: num(d.rows.length - reached), tone: d.rows.length > reached ? 'accent' : undefined },
          { label: t('ch.stats.notStarted'), value: num(d.idle.length) },
          { label: roundLabel(c.period, c.round.start, c.round.end), value: <span className="text-lg sm:text-xl">{c.status === 'paused' ? t('ch.status.paused') : <TimeLeft round={c.round} />}</span> },
        ]}
      />
      {d.rows.length > 0 && (
        <SectionCard title={t('ch.page.ranking')} subtitle={t('ch.page.rankingHelp')}>
          <RankList items={d.rows.map((r) => inRound(r, c.metric, c.levels, true))} onOpen={onOpen} />
        </SectionCard>
      )}
      <IdleList title={t('ch.stats.notStarted')} note={d.rows.length ? undefined : t('ch.page.nobodyYet')} items={d.idle.map(idle)} allDone={t('ch.page.allStarted')} onOpen={onOpen} />
    </>
  )
}
