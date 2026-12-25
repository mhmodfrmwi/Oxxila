// Turns the partners of a challenge into rows of the shared lists: live, in a finished round, and over all of them.
import { Medal } from 'lucide-react'
import type { ChIdleRow, ChLeader, ChLevel, ChMetric, ChRoundAward, ChRoundRow } from '../../../../types/partnerAdmin'
import { tierLabel } from '../hub/hooks'
import { agoIn } from '../people/hooks'
import type { IdleItem } from '../people/IdleList'
import type { RankItem } from '../people/RankList'
import { useChLabels } from './labels'

export function useChPeople() {
  const { t, i18n, unit, reward, money, num } = useChLabels()

  /** "Won 50 points · waiting for delivery". Without the right to see money it only says a reward. */
  const awardText = (awards: ChRoundAward[]) => {
    const kept = awards.filter((a) => a.status !== 'cancelled')
    if (!kept.length) return null
    const what = kept.map((a) => (a.value === undefined ? t('ch.rounds.aReward') : reward({ rewardType: a.rewardType, value: a.value })))
    return { won: t('ch.people.won', { what: [...new Set(what)].join(' + ') }), pending: kept.some((a) => a.status === 'pending') }
  }

  /** What came out of it: what they won, or how far they were. */
  const outcome = (r: Pick<ChRoundRow, 'awards' | 'status' | 'goal' | 'value'>, metric: ChMetric, live: boolean) => {
    const award = awardText(r.awards)
    const missing = Math.max(0, r.goal - r.value)
    return (
      <>
        {award && <span className="font-semibold text-support-success">{award.won}</span>}
        {award?.pending && <span className="text-xs text-support-warning">{t('ch.round.award.pending')}</span>}
        {!award && missing === 0 && <span className="font-semibold text-support-success">{t('ch.state.reached')}</span>}
        {missing > 0 && (live || !award) && <span className={award ? 'text-xs' : r.status === 'close' ? 'font-medium text-support-warning' : undefined}>{t(live ? (award ? 'ch.people.leftNext' : 'ch.people.left') : 'ch.round.missed', { missing: unit(metric, missing) })}</span>}
      </>
    )
  }

  const inRound = (r: ChRoundRow, metric: ChMetric, levels: ChLevel[], live: boolean): RankItem => {
    const finished = r.levelsReached >= levels.length
    return {
      id: r.partner,
      name: r.name,
      avatar: r.avatar,
      tier: r.tier,
      rank: r.rank,
      sub: live && r.lastAt ? t('ch.live.lastMove', { ago: agoIn(r.lastAt, i18n.language) }) : undefined,
      value: unit(metric, r.value),
      of: finished ? undefined : t('ch.table.ofGoal', { goal: unit(metric, r.goal) }),
      percent: r.percent,
      tone: finished ? 'reached' : r.status === 'close' ? 'close' : 'started',
      end: outcome(r, metric, live),
    }
  }

  /** What they earned over all the rounds. */
  const earned = (l: Pick<ChLeader, 'cash' | 'points' | 'boosts'>) =>
    [l.cash ? money(l.cash) : null, l.points ? t('ch.reward.points', { value: num(l.points) }) : null, l.boosts ? t('ch.rounds.boosts', { count: l.boosts }) : null].filter(Boolean).join(' · ')

  const leader = (l: ChLeader): RankItem => ({
    id: l.partner,
    name: l.name,
    avatar: l.avatar,
    tier: l.tier,
    rank: l.rank,
    sub: t('ch.people.lastJoined', { ago: agoIn(l.lastRound, i18n.language) }),
    value: t('ch.people.reachedTimes', { count: l.reached, n: num(l.reached) }),
    of: t('ch.people.ofJoined', { count: l.joined, n: num(l.joined) }),
    percent: l.joined ? (l.reached / l.joined) * 100 : 0,
    tone: l.reached ? 'reached' : 'started',
    end: (
      <>
        {earned(l) && <span className="font-semibold text-support-success">{earned(l)}</span>}
        {l.firsts > 0 && <span className="inline-flex items-center gap-1 text-xs"><Medal size={14} aria-hidden /> {t('ch.people.firstTimes', { count: l.firsts, n: num(l.firsts) })}</span>}
      </>
    ),
  })

  const idle = (r: ChIdleRow): IdleItem => ({
    partner: r.partner,
    name: r.name,
    code: r.code,
    avatar: r.avatar,
    group: r.group,
    line: r.group === 'before' && r.lastRound
      ? t('ch.people.cameBefore', { count: r.times, n: num(r.times), ago: agoIn(r.lastRound, i18n.language) })
      : [r.code, tierLabel(r.tier, i18n.language)].filter(Boolean).join(' · '),
  })

  return { inRound, leader, idle, earned, outcome }
}
