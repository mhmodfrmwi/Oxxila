// Finished rounds: the list of them, and who got what in one.
import { ChevronLeft, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getChallengeRounds } from '../../../../api/partnerAdmin'
import { adminChallengeRoundPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ChLevel, ChMetric, ChPastRound, ChRewards, ChRoundAward, ChRoundRow } from '../../../../types/partnerAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { useApi } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, PartnerLink, StatusBadge } from '../hub/kit'
import { RankBadge } from './RankBadge'
import { useChLabels, useRoundLabel } from './labels'
import { PartnerStatePill, ProgressBar } from './shared'

const textButton = cn('rounded-lg text-accent hover:underline', focusRingClasses)

/** "750 EGP · 30 points to 3 partners". Without the right to see money it only says how many got a reward. */
function RewardsGiven({ rewards: r }: { rewards: ChRewards }) {
  const { t, money, num } = useChLabels()
  if (r.winners === 0) return <span className="text-primary-text/70">{t('ch.rounds.noRewards')}</span>
  const what = [r.cash ? money(r.cash) : null, r.points ? t('ch.reward.points', { value: num(r.points) }) : null, r.boosts ? t('ch.rounds.boosts', { count: r.boosts }) : null].filter(Boolean)
  return (
    <>
      <span className="text-primary-text/70">{t(r.winners === 1 ? 'ch.rounds.givenOne' : 'ch.rounds.given', { what: what.join(' · ') || t('ch.rounds.aReward'), count: r.winners })}</span>
      {r.pending > 0 && <span className="text-support-warning">{t('ch.rounds.pending', { count: r.pending })}</span>}
    </>
  )
}

export function RoundRow({ round: r }: { round: ChPastRound }) {
  const { t, name, unit, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const { joined, reached } = r.stats
  return (
    <li className="border-t border-primary-text/10 first:border-t-0">
      <Link to={adminChallengeRoundPath(r._id)} className={cn('-mx-3 flex items-center gap-3 rounded-xl px-3 py-4 transition-colors hover:bg-primary-text/[0.04]', focusRingClasses)}>
        <span className="grid min-w-0 flex-1 gap-x-6 gap-y-3 md:grid-cols-3 md:items-center">
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-sm text-primary-text">{name(r.challenge)}</b>
            <span className="text-xs text-primary-text/70">
              {t(`ch.period.${r.challenge.period}`)} · {roundLabel(r.challenge.period, r.start, r.end)}
            </span>
          </span>
          <span className="flex min-w-0 flex-col gap-1.5 text-sm tabular-nums text-primary-text">
            {t(reached > 0 ? 'ch.rounds.reachedOf' : 'ch.rounds.nobodyReached', { reached: num(reached), joined: num(joined) })}
            <ProgressBar percent={(reached / joined) * 100} tone="reached" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 text-xs tabular-nums">
            {r.first && (
              <span className="text-sm text-primary-text">
                {t('ch.rounds.firstIs', { name: r.first.name })} <span className="text-xs text-primary-text/70">({unit(r.challenge.metric, r.first.value)})</span>
              </span>
            )}
            <RewardsGiven rewards={r.rewards} />
          </span>
        </span>
        <ChevronLeft size={16} className="shrink-0 text-primary-text/50 ltr:rotate-180" aria-hidden />
      </Link>
    </li>
  )
}

const STEP = 20
const MAX = 100

/** The rounds nobody joined: one line, opened on request so daily challenges don't bury the rest. */
export function EmptyRounds({ count, challenge }: { count: number; challenge: string }) {
  const { t, num } = useChLabels()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-primary-text/[0.04] p-4 text-sm">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-primary-text/70">
        {t(count === 1 ? 'ch.rounds.emptyOne' : 'ch.rounds.emptyMany', { count: num(count) })}
        <button type="button" aria-expanded={open} className={textButton} onClick={() => setOpen(!open)}>{t(open ? 'ch.rounds.hideEmpty' : 'ch.rounds.showEmpty')}</button>
      </p>
      {open && <EmptyList challenge={challenge} />}
    </div>
  )
}

function EmptyList({ challenge }: { challenge: string }) {
  const { t, name } = useChLabels()
  const roundLabel = useRoundLabel()
  const [limit, setLimit] = useState(STEP)
  const { data, error, reload } = useApi((signal) => getChallengeRounds({ challenge: challenge || undefined, empty: true, limit }, { signal }), [challenge, limit])
  if (!data) return error ? <ErrorBlock onRetry={reload} /> : <LoadingBlock />
  const left = Math.min(MAX, data.pagination.total) - data.rows.length
  return (
    <>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
        {data.rows.map((r) => (
          <li key={r._id} className="min-w-0">
            <span className="text-primary-text">{name(r.challenge)}</span>{' '}
            <span className="text-xs text-primary-text/70">{roundLabel(r.challenge.period, r.start, r.end)}</span>
          </li>
        ))}
      </ul>
      {left > 0 && <button type="button" className={cn(textButton, 'self-start')} onClick={() => setLimit(Math.min(MAX, limit + STEP))}>{t('ch.showMore', { count: Math.min(STEP, left) })}</button>}
    </>
  )
}

const AWARD_TONE = { confirmed: 'ok', pending: 'warn', cancelled: 'neutral' } as const

function AwardLine({ award: a }: { award: ChRoundAward }) {
  const { t, reward } = useChLabels()
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm text-primary-text">
      {a.value === undefined ? t('ch.rounds.aReward') : reward({ rewardType: a.rewardType, value: a.value })}
      <StatusBadge tone={AWARD_TONE[a.status]}>{t(`ch.round.award.${a.status}`)}</StatusBadge>
    </span>
  )
}

const PAGE = 15

/** One group of a finished round: those who reached the goal, or those who didn't. */
export function RoundGroup({ title, rows, metric, levels, onMessage }: { title: string; rows: ChRoundRow[]; metric: ChMetric; levels: ChLevel[]; onMessage?: (rows: ChRoundRow[]) => void }) {
  const { t, unit, num } = useChLabels()
  const [shown, setShown] = useState(PAGE)
  if (rows.length === 0) return null
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <h3 className="text-sm font-bold text-primary-text">
          {title} <span className="font-normal tabular-nums text-primary-text/70">({num(rows.length)})</span>
        </h3>
        {onMessage && (
          <AdminButton variant="secondary" size="sm" onClick={() => onMessage(rows)}>
            <Send size={14} className="rtl:-scale-x-100" aria-hidden />
            {t('ch.live.message')}
          </AdminButton>
        )}
      </div>
      <ol>
        {rows.slice(0, shown).map((r) => {
          const missing = Math.max(0, r.goal - r.value)
          return (
            <li key={r.partner} className="flex items-start gap-3 border-t border-primary-text/10 py-3 md:items-center">
              <RankBadge rank={r.rank} />
              <div className="grid min-w-0 flex-1 gap-x-5 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:items-center">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <PartnerLink id={r.partner} name={r.name} />
                  {(r.status === 'close' || (r.status === 'reached' && levels.length > 1)) && <PartnerStatePill status={r.status} levelsReached={r.levelsReached} levels={levels.length} />}
                </span>
                <span className="flex min-w-0 flex-col gap-1.5 text-sm tabular-nums text-primary-text">
                  <span>
                    {unit(metric, r.value)}
                    {missing > 0 && <span className="text-primary-text/70"> {t('ch.table.ofGoal', { goal: unit(metric, r.goal) })}</span>}
                  </span>
                  <ProgressBar percent={r.percent} tone={missing === 0 ? 'reached' : r.status === 'close' ? 'close' : 'started'} />
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  {r.awards.map((a) => <AwardLine key={a.level} award={a} />)}
                  {r.awards.length === 0 && (
                    <span className="text-sm text-primary-text/70">{r.status === 'reached' ? t('ch.round.noAward') : t('ch.round.missed', { missing: unit(metric, missing) })}</span>
                  )}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
      {rows.length > shown && <button type="button" className={cn(textButton, 'px-3 py-1.5 text-sm')} onClick={() => setShown(shown + PAGE)}>{t('ch.showMore', { count: rows.length - shown })}</button>}
    </section>
  )
}
