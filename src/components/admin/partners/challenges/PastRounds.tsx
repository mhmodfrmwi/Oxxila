// Results of finished rounds: one line each, and the rounds nobody joined folded in one line.
import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getChallengeRounds } from '../../../../api/partnerAdmin'
import { adminChallengeRoundPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ChPastRound, ChPeriod, ChRewards } from '../../../../types/partnerAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminPagination } from '../../ui/AdminPagination'
import { EmptyState } from '../../ui/EmptyState'
import { useApi } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard } from '../hub/kit'
import { RankBadge } from './RankBadge'
import { useChLabels, useRoundLabel } from './labels'

const textButton = cn('rounded-lg text-accent hover:underline', focusRingClasses)

/** "750 EGP · 30 points to 3 partners". Without the right to see money it only says how many got a reward. */
function RewardsGiven({ rewards: r }: { rewards: ChRewards }) {
  const { t, money, num } = useChLabels()
  if (r.winners === 0) return <span>{t('ch.rounds.noRewards')}</span>
  const what = [r.cash ? money(r.cash) : null, r.points ? t('ch.reward.points', { value: num(r.points) }) : null, r.boosts ? t('ch.rounds.boosts', { count: r.boosts }) : null].filter(Boolean)
  return (
    <>
      <span>{t(r.winners === 1 ? 'ch.rounds.givenOne' : 'ch.rounds.given', { what: what.join(' · ') || t('ch.rounds.aReward'), count: r.winners })}</span>
      {r.pending > 0 && <span className="text-support-warning">{t('ch.rounds.pending', { count: r.pending })}</span>}
    </>
  )
}

/** The date first: that is what people look for. The challenge's name only where several are mixed. */
function RoundRow({ round: r, named }: { round: ChPastRound; named: boolean }) {
  const { t, name, unit, num } = useChLabels()
  const roundLabel = useRoundLabel()
  return (
    <li className="border-t border-primary-text/10 first:border-t-0">
      <Link to={adminChallengeRoundPath(r._id)} className={cn('group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-primary-text/[0.03] sm:px-5', focusRingClasses)}>
        <span className="grid min-w-0 flex-1 gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] md:items-center">
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-[15px] font-semibold text-primary-text group-hover:text-accent">{roundLabel(r.challenge.period, r.start, r.end)}</b>
            {named && <span className="text-xs text-primary-text/70">{name(r.challenge)} · {t(`ch.period.${r.challenge.period}`)}</span>}
          </span>
          <ol className="flex min-w-0 flex-col gap-1.5">
            {r.top3.map((p) => (
              <li key={p.partner} className="flex min-w-0 items-center gap-2 text-sm">
                <RankBadge rank={p.rank} />
                <span className="truncate text-primary-text">{p.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-primary-text/65">{unit(r.challenge.metric, p.value)}</span>
              </li>
            ))}
          </ol>
          <span className="flex min-w-0 flex-col gap-0.5 text-xs tabular-nums text-primary-text/70">
            <b className="text-sm font-medium text-primary-text">{t('ch.rounds.joinedReached', { joined: num(r.stats.joined), reached: num(r.stats.reached) })}</b>
            <RewardsGiven rewards={r.rewards} />
          </span>
        </span>
        <ChevronLeft size={16} className="shrink-0 text-primary-text/45 ltr:rotate-180" aria-hidden />
      </Link>
    </li>
  )
}

interface Scope {
  challenge?: string
  period?: ChPeriod
}

/** Give it a key when what it covers changes, so it starts from the first page. */
export function PastRounds({ challenge, period }: Scope) {
  const { t, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi((signal) => getChallengeRounds({ challenge, period, page }, { signal }), [challenge, period, page])
  if (!data) return error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />

  // A round belongs to the month of its last day. Monthly rounds are named after it already.
  const months: { label: string; rows: ChPastRound[] }[] = []
  for (const r of data.rows) {
    const lastDay = new Date(new Date(r.end).getTime() - 1).toISOString()
    const label = roundLabel('month', lastDay, r.end)
    if (months.at(-1)?.label === label) months.at(-1)!.rows.push(r)
    else months.push({ label, rows: [r] })
  }

  return (
    <div className="flex flex-col gap-5" aria-busy={loading}>
      {data.pagination.total === 0 && (
        <SectionCard>
          <EmptyState bare title={t(data.empty > 0 ? 'ch.rounds.nobodyJoined' : 'ch.rounds.empty')} description={t(data.empty > 0 ? 'ch.rounds.nobodyJoinedHelp' : 'ch.rounds.emptyHelp')} />
        </SectionCard>
      )}
      {months.map((m) => (
        <section key={m.label} className="flex flex-col gap-2.5">
          <h2 className="text-base font-bold text-primary-text">{m.label}</h2>
          <SectionCard className="!gap-0 !p-0"><ul>{m.rows.map((r) => <RoundRow key={r._id} round={r} named={!challenge} />)}</ul></SectionCard>
        </section>
      ))}
      {data.pagination.pages > 1 && (
        <AdminPagination page={data.pagination.page} totalPages={data.pagination.pages} onPageChange={setPage} summary={t('ch.rounds.count', { count: num(data.pagination.total) })} />
      )}
      {data.empty > 0 && <EmptyRounds count={data.empty} challenge={challenge} period={period} />}
    </div>
  )
}

const STEP = 20
const MAX = 100

/** The rounds nobody joined: one line, opened on request so daily challenges don't bury the rest. */
function EmptyRounds({ count, ...scope }: Scope & { count: number }) {
  const { t, num } = useChLabels()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-primary-text/[0.04] p-4 text-sm">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-primary-text/70">
        {t(count === 1 ? 'ch.rounds.emptyOne' : 'ch.rounds.emptyMany', { count: num(count) })}
        <button type="button" aria-expanded={open} className={textButton} onClick={() => setOpen(!open)}>{t(open ? 'ch.rounds.hideEmpty' : 'ch.rounds.showEmpty')}</button>
      </p>
      {open && <EmptyList {...scope} />}
    </div>
  )
}

function EmptyList({ challenge, period }: Scope) {
  const { t, name } = useChLabels()
  const roundLabel = useRoundLabel()
  const [limit, setLimit] = useState(STEP)
  const { data, error, reload } = useApi((signal) => getChallengeRounds({ challenge, period, empty: true, limit }, { signal }), [challenge, period, limit])
  if (!data) return error ? <ErrorBlock onRetry={reload} /> : <LoadingBlock />
  const left = Math.min(MAX, data.pagination.total) - data.rows.length
  return (
    <>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
        {data.rows.map((r) => (
          <li key={r._id} className="min-w-0">
            <span className="text-primary-text">{roundLabel(r.challenge.period, r.start, r.end)}</span>
            {!challenge && <span className="text-xs text-primary-text/70"> · {name(r.challenge)}</span>}
          </li>
        ))}
      </ul>
      {left > 0 && <button type="button" className={cn(textButton, 'self-start')} onClick={() => setLimit(Math.min(MAX, limit + STEP))}>{t('ch.showMore', { count: Math.min(STEP, left) })}</button>}
    </>
  )
}
