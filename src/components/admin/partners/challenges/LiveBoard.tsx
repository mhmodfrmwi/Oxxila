// The live ranking page: a card per challenge, and everyone's place in the chosen one.
import { Gift, Send } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import type { ChLevel, ChListItem, ChMetric, ChRankRow } from '../../../../types/partnerAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { PartnerLink, Pill } from '../hub/kit'
import { formatAgo } from '../../../../utils/partnerHub'
import { usePT } from '../hub/hooks'
import { RankBadge } from './RankBadge'
import { PartnerStatePill, ProgressBar, TimeLeft } from './shared'
import { useChLabels } from './labels'

export function ChallengeCards({ list, selected, onSelect }: { list: ChListItem[]; selected: string; onSelect: (id: string) => void }) {
  const { t, name, num } = useChLabels()
  return (
    <div role="radiogroup" aria-label={t('ch.pickChallenge')} className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
      {list.map((c) => {
        const on = c._id === selected
        return (
          <button
            key={c._id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onSelect(c._id)}
            className={cn(
              'flex min-w-0 flex-col gap-1 rounded-2xl border p-3 text-start transition-colors sm:p-4',
              focusRingClasses,
              on ? 'border-accent bg-accent/[0.08] ring-1 ring-inset ring-accent' : 'border-primary-text/10 bg-primary-text/[0.03] hover:border-accent/40',
            )}
          >
            <span className="text-xs text-primary-text/70">
              {t(`ch.period.${c.period}`)} · {c.status === 'paused' ? t('ch.status.paused') : <TimeLeft round={c.round} />}
            </span>
            <span className="text-sm leading-6 font-bold text-primary-text">{name(c)}</span>
            <span className="text-xs tabular-nums text-primary-text/70">
              {c.stats.joined > 0
                ? t('ch.live.card', { joined: num(c.stats.joined), eligible: num(c.stats.eligible), reached: num(c.stats.reached) })
                : t('ch.live.nobody')}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** What reaching each goal gives. */
export function GoalChips({ metric, levels }: { metric: ChMetric; levels: ChLevel[] }) {
  const { t, unit, reward } = useChLabels()
  return (
    <ul className="flex flex-wrap gap-2" aria-label={t('ch.modal.levels')}>
      {levels.map((l, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
          <Gift size={13} aria-hidden className="shrink-0" />
          {t('ch.live.goalReward', { goal: unit(metric, l.target), reward: reward(l) })}
        </li>
      ))}
    </ul>
  )
}

/** What reaching the goal gives, and what was won so far this round. */
export function RewardLine({ challenge: c }: { challenge: ChListItem }) {
  const { t, money, num } = useChLabels()
  const r = c.rewards
  const won = [
    t('ch.live.won', { count: r.winners }),
    r.cash ? money(r.cash) : null,
    r.points ? t('ch.reward.points', { value: num(r.points) }) : null,
    r.boosts ? t('ch.rounds.boosts', { count: r.boosts }) : null,
    r.pending ? t('ch.rounds.pending', { count: r.pending }) : null,
  ].filter(Boolean)
  return (
    <div className="flex flex-col gap-2">
      <GoalChips metric={c.metric} levels={c.levels} />
      <p className="text-xs tabular-nums text-primary-text/70">{r.winners > 0 ? won.join(' · ') : t('ch.live.noWinners')}</p>
    </div>
  )
}

const PAGE = 15

function Group({ title, rows, challenge: c }: { title: string; rows: ChRankRow[]; challenge: ChListItem }) {
  const { t, unit, num } = useChLabels()
  const { i18n } = usePT()
  const [shown, setShown] = useState(PAGE)
  if (rows.length === 0) return null
  return (
    <section>
      <h3 className="pb-2 text-sm font-bold text-primary-text">
        {title} <span className="font-normal tabular-nums text-primary-text/70">({num(rows.length)})</span>
      </h3>
      <ol>
        {rows.slice(0, shown).map((r) => {
          const finished = r.levelsReached >= c.levels.length
          return (
            <li key={r.partner} className="flex items-start gap-3 border-t border-primary-text/10 py-3 md:items-center">
              <RankBadge rank={r.rank} />
              <div className="grid min-w-0 flex-1 gap-x-5 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_9rem] md:items-center">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <PartnerLink id={r.partner} name={r.name} />
                    {(r.status === 'close' || (r.status === 'reached' && c.levels.length > 1)) && (
                      <PartnerStatePill status={r.status} levelsReached={r.levelsReached} levels={c.levels.length} />
                    )}
                  </span>
                  {r.lastAt && <span className="text-xs text-primary-text/70">{t('ch.live.lastMove', { ago: formatAgo(r.lastAt, i18n.language) })}</span>}
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="text-sm tabular-nums text-primary-text">
                    {unit(c.metric, r.value)}
                    <span className="text-primary-text/70"> {t('ch.table.ofGoal', { goal: unit(c.metric, r.goal) })}</span>
                  </span>
                  <ProgressBar percent={r.percent} tone={finished ? 'reached' : r.status === 'close' ? 'close' : 'started'} />
                </div>
                {finished ? (
                  <span className="text-sm font-medium text-support-success">{t('ch.live.finished')}</span>
                ) : (
                  <span className="flex flex-wrap items-baseline gap-x-1.5 text-sm md:flex-col">
                    <span className="text-xs text-primary-text/70">{t(r.levelsReached > 0 ? 'ch.live.leftNext' : 'ch.live.left')}</span>
                    <b className="tabular-nums text-primary-text">{unit(c.metric, Math.max(0, r.goal - r.value))}</b>
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {rows.length > shown && (
        <button type="button" className={cn('rounded-lg px-3 py-1.5 text-sm text-accent hover:underline', focusRingClasses)} onClick={() => setShown(shown + PAGE)}>
          {t('ch.showMore', { count: rows.length - shown })}
        </button>
      )}
    </section>
  )
}

/** Everyone in one list: reached, on the way, then those who haven't started. */
export function LiveRanking({ rows, challenge, onMessage }: { rows: ChRankRow[]; challenge: ChListItem; onMessage?: (rows: ChRankRow[]) => void }) {
  const { t, num } = useChLabels()
  const [all, setAll] = useState(false)
  const idle = rows.filter((r) => r.status === 'notStarted')
  const names = all ? idle : idle.slice(0, PAGE)
  return (
    <div className="flex flex-col gap-6">
      <Group title={t('ch.live.reached')} rows={rows.filter((r) => r.status === 'reached')} challenge={challenge} />
      <Group title={t('ch.live.onTheWay')} rows={rows.filter((r) => r.status === 'close' || r.status === 'started')} challenge={challenge} />
      {idle.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl bg-primary-text/[0.04] p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-primary-text">
              {t('ch.stats.notStarted')} <span className="font-normal tabular-nums text-primary-text/70">({num(idle.length)})</span>
            </h3>
            <ul className="mt-2 flex flex-wrap gap-2 text-sm">
              {names.map((r) => <li key={r.partner}><Pill><PartnerLink id={r.partner} name={r.name} /></Pill></li>)}
              {idle.length > names.length && (
                <li>
                  <button type="button" className={cn('rounded-lg px-2 text-sm text-accent hover:underline', focusRingClasses)} onClick={() => setAll(true)}>
                    {t('ch.showMore', { count: idle.length - names.length })}
                  </button>
                </li>
              )}
            </ul>
          </div>
          {onMessage && (
            <AdminButton variant="secondary" size="sm" className="shrink-0 self-start" onClick={() => onMessage(idle)}>
              <Send size={14} className="rtl:-scale-x-100" aria-hidden />
              {t('ch.live.message')}
            </AdminButton>
          )}
        </section>
      )}
    </div>
  )
}
