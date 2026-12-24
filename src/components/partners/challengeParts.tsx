// Pieces of the challenges pages: the card, the countdown, the reward line and the "you won" dialog.
import { CalendarClock, Check, ChevronLeft, Clapperboard, Gift, Trophy, Zap, type LucideIcon } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_POINTS_PATH } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { ChallengeItem, ChallengePeriod, ChallengesPayload, ChallengeState, ChallengeWin, RewardType } from '../../types/partnerDash'
import { challengeName, challengeUnit, challengePath, dayLabel, egp, lastDayLabel, monthLabel, num, rewardText, timeLeft } from '../../utils/partnerDash'
import { Hint } from './help/Hint'
import { usePartner } from './partnerContext'
import { useSecondsLeft } from './useSecondsLeft'
import { REWARD_TINT } from './challengeLook'
import { Meter, PButton, PDialog, PLink, Tag } from './ui'

const REWARD_ICON: Record<RewardType, LucideIcon> = { cash: Gift, boost: Zap, points: Trophy }
export const RewardIcon = ({ type, size = 18 }: { type: RewardType; size?: number }) => {
  const Icon = REWARD_ICON[type]
  return <Icon size={size} strokeWidth={1.7} aria-hidden />
}

const STATE_TONE: Record<ChallengeState, 'ok' | 'wa' | 'gr' | undefined> = { running: undefined, close: 'wa', done: 'ok', notStarted: 'gr', upcoming: 'gr' }
export function StateTag({ state, single }: { state: ChallengeState; single?: boolean }) {
  const { t } = useTranslation('hub')
  return <Tag tone={STATE_TONE[state]}>{state === 'done' && single ? t('pChal.doneOne') : t(`pChal.state.${state}`)}</Tag>
}

/** The line under a challenge name: when it ends, or when it starts. */
export function TimeLine({ c, className }: { c: ChallengeItem; className?: string }) {
  const { t, i18n } = useTranslation('hub')
  const left = useSecondsLeft(c.secondsLeft)
  const text = c.upcoming && c.startsAt ? t('pChal.starts', { date: dayLabel(c.startsAt, i18n.language) }) : timeLeft(t, left)
  return <span className={cn('inline-flex items-center gap-1.5', className)}><CalendarClock size={15} strokeWidth={1.7} aria-hidden />{text}</span>
}

/** One segment per order when the goal is a small count, a single bar otherwise. */
export function Progress({ c, label }: { c: ChallengeItem; label: string }) {
  const done = c.state === 'done'
  const parts = c.metric !== 'sales' && c.goal <= 12 ? c.goal : 1
  const share = done ? 100 : c.percent
  const fill = (i: number) => (parts === 1 ? share : done || i < c.progress ? 100 : 0)
  return (
    <span className="pp-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)}>
      {Array.from({ length: parts }, (_, i) => <i key={i}><b style={{ width: `${fill(i)}%` }} /></i>)}
    </span>
  )
}

/** A challenge as a plain white card: title, period, time left, progress, reward. */
export function ChallengeCard({ c }: { c: ChallengeItem }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const done = c.state === 'done'
  const name = challengeName(c, lang)
  const live = c.state === 'running' || c.state === 'close'
  return (
    <Link to={challengePath(c._id)} className="pp-cc h-full" aria-label={name}>
      <div className="flex flex-1 flex-col gap-3 p-[18px]">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-[16px] leading-[1.5] font-semibold text-[var(--pp-ink)]">{name}</h3>
          <span className="flex flex-none flex-wrap items-center justify-end gap-1.5">
            <Tag tone="gr">{t(`pChal.period.${c.period}`)}</Tag>
            {c.exclusive ? <Tag>{t('pChal.exclusive')}</Tag> : null}
          </span>
        </div>
        <TimeLine c={c} className="pp-m pp-s" />
        <div className="mt-auto flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2 text-[14px]">
            <b className="font-semibold">{done ? challengeUnit(t, c.metric, c.progress) : t('pHome.progressOf', { value: num(c.progress), target: challengeUnit(t, c.metric, c.goal) })}</b>
            <span className="pp-m pp-s" dir="ltr">{Math.round(done ? 100 : c.percent)}%</span>
          </div>
          <Meter percent={done ? 100 : c.percent} label={name} />
          <div className="flex items-center justify-between gap-2 pp-s">
            {live ? <span className="pp-m">{t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</span> : <StateTag state={c.state} single={c.levels.length === 1} />}
            {c.levels.length > 1 ? <span className="pp-m">{t('pChal.levelOf', { n: Math.min(c.levelsReached + 1, c.levels.length), total: c.levels.length })}</span> : null}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-[var(--pp-line)] px-[18px] py-3">
        <span className="flex items-center gap-2"><span className="pp-m pp-s">{t('pChal.reward')}</span><span className="pp-tag"><RewardIcon type={step.rewardType} size={15} /><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></span></span>
        <ChevronLeft size={18} strokeWidth={2} aria-hidden className="text-[var(--pp-link)] ltr:-scale-x-100" />
      </div>
    </Link>
  )
}

/** "You won": shown once, then closed for good with POST /seen. Cash and points may still be on the way. */
export function WinDialog({ win, onClose, onSee }: { win: { count: number; latest: ChallengeWin }; onClose: () => void; onSee: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const w = win.latest
  const reward = rewardText(t, w.rewardType, w.value)
  const note = w.rewardType === 'boost' ? t('pChal.winNote.boost', { date: lastDayLabel(w.periodEnd, i18n.language) }) : t(`pChal.winNote.${w.rewardType}.${w.status}`)
  return (
    <PDialog
      title={t('pChal.winTitle', { reward })}
      lead={t('pChal.winLead', { name: challengeName(w.challenge, i18n.language) })}
      onClose={onClose}
      footer={<><PButton onClick={onClose}>{t('pChal.winOk')}</PButton><PButton kind="l" onClick={onSee}>{t('pChal.winSee')}</PButton></>}
    >
      <div className="pp-win">
        <span className="pp-win-ic"><RewardIcon type={w.rewardType} size={30} /></span>
        <div className="pp-win-v"><bdi>{reward}</bdi></div>
        {w.levelCount > 1 ? <Tag>{t('pChal.levelOf', { n: w.level + 1, total: w.levelCount })}</Tag> : null}
      </div>
      <p className="mt-3.5 flex items-start gap-2"><Check size={18} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 shrink-0" /><span>{note}{w.rewardType === 'points' ? <> <Link to={PARTNERS_POINTS_PATH} className="font-semibold text-[var(--pp-link)] underline underline-offset-4">{t('pChal.pointsUse')}</Link></> : null}</span></p>
      {win.count > 1 ? <p className="pp-m mt-2">{t('pChal.winMore', { count: win.count - 1 })}</p> : null}
          </PDialog>
  )
}

/** The best video of the month: the prize, when it ends, and whether they are in it. */
export function ContestCard({ contest }: { contest: NonNullable<ChallengesPayload['contest']> }) {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const lang = i18n.language
  const { last } = contest
  return (
    <section className="pp-card flex flex-wrap items-center gap-x-4 gap-y-3" aria-labelledby="pc-contest">
      <span className="pc-ic cash"><Clapperboard size={19} strokeWidth={1.7} aria-hidden /></span>
      <div className="min-w-0 flex-1 basis-56">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="pc-contest" className="pp-h3 !text-[17px]">{t('pChal.contest.title', { month: monthLabel(contest.month, lang) })}</h2>
          <Tag tone="ok">{t('pChal.contest.prize', { prize: egp(t, contest.prize) })}</Tag>
        </div>
        <p className="pp-m mt-0.5 text-[13.5px]">{t('pChal.contest.text')}</p>
        <p className="mt-1.5 text-[13.5px]"><b className="font-semibold">{contest.entries ? t('pChal.contest.entries', { count: contest.entries }) : t('pChal.contest.none')}</b><span className="pp-m"> · {t('pChal.contest.ends', { date: lastDayLabel(contest.endsAt, lang) })}</span></p>
        {last ? <p className="pp-m pp-s mt-0.5">{t(last.mine ? 'pChal.contest.lastMine' : 'pChal.contest.last', { month: monthLabel(last.month, lang), name: last.name })}</p> : null}
      </div>
      {shell.tabs.deliveries ? <PLink kind="l" size="sm" to={`${PARTNERS_ADD_CONTENT_PATH}?type=post`}>{t('pChal.contest.add')}</PLink> : null}
    </section>
  )
}

/** The goal as one sentence with the number highlighted, built from what it counts, how many and when. */
export function GoalSentence({ c }: { c: ChallengeItem }) {
  const { t } = useTranslation('hub')
  const when = t(`pChal.when.${c.period}`)
  const num0 = <span className="num" />
  if (c.metric === 'sales') return <Trans t={t} i18nKey="pChal.goalSales" values={{ amount: num(c.goal), when }} components={[num0]} />
  return <Trans t={t} i18nKey={c.metric === 'newCustomers' ? 'pChal.goalCustomers' : c.metric === 'content' ? 'pChal.goalPosts' : 'pChal.goalOrders'} count={c.goal} values={{ when }} components={[num0]} />
}

/** The seconds left of the group: the earliest end among its running challenges. Null when none of them has an end to show. */
export function GroupClock({ list }: { list: ChallengeItem[] }) {
  const { t, i18n } = useTranslation('hub')
  const running = list.filter((c) => !c.upcoming && c.secondsLeft > 0)
  const soonest = running.length ? Math.min(...running.map((c) => c.secondsLeft)) : 0
  const left = useSecondsLeft(soonest)
  const next = list.filter((c) => c.upcoming && c.startsAt).sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))[0]
  const text = running.length ? timeLeft(t, left) : next?.startsAt ? t('pChal.starts', { date: dayLabel(next.startsAt, i18n.language) }) : ''
  if (!text) return null
  return <span className="pc-clock"><CalendarClock size={15} strokeWidth={1.7} aria-hidden />{text}</span>
}

/** One group of challenges that share a period: a dark badge, the title, the time left, then a row for each. */
export function PeriodGroup({ period, list, hint }: { period: ChallengePeriod; list: ChallengeItem[]; /** Only the first group explains the periods. */ hint?: boolean }) {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card pc-group" aria-label={t(`pChal.g.${period}.title`)}>
      <header className="pc-head">
        <div className="pc-title">
          <span className="pc-badge">{t(`pChal.g.${period}.badge`)}</span>
          <div><span className="ph-line"><h2 className="pp-h3 !text-[17px]">{t(`pChal.g.${period}.title`)}</h2>{hint ? <Hint topic="challenges" step="period" about={t(`pChal.g.${period}.title`)} /> : null}</span><div className="pp-m pp-s !text-[13px]">{t(`pChal.g.${period}.sub`)}</div></div>
        </div>
        <GroupClock list={list} />
      </header>
      {list.map((c) => <ChallengeRow key={c._id} c={c} />)}
    </section>
  )
}

/** A challenge as a wide row: the goal and its ladder on one side, the next prize on the other. The whole row opens the challenge. */
export function ChallengeRow({ c }: { c: ChallengeItem }) {
  const { t, i18n } = useTranslation('hub')
  const name = challengeName(c, i18n.language)
  const done = c.state === 'done'
  const multi = c.levels.length > 1
  const reached = c.levels.filter((l) => l.reached)
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const top = Math.max(c.goal, ...c.levels.map((l) => l.target), 1)
  const percent = Math.min(100, done ? 100 : c.percent)
  const next = multi && !done ? Math.max(0, step.target - c.progress) : c.missing
  const started = c.progress > 0
  const stageNow = Math.min(c.levelsReached + 1, c.levels.length)
  const left = done ? t('pChal.state.done') : !started && !multi ? t('pChal.state.notStarted') : multi ? t('pChal.stage', { n: stageNow, total: c.levels.length }) : `${Math.round(percent)}%`
  const sameType = reached.length > 0 && reached.every((l) => l.rewardType === reached[0].rewardType)
  const won = reached.length === 0 ? '' : sameType ? rewardText(t, reached[0].rewardType, reached.reduce((a, l) => a + l.value, 0)) : rewardText(t, reached[reached.length - 1].rewardType, reached[reached.length - 1].value)
  const prizeLine = done ? t('pChal.prizeAll') : reached.length ? t('pChal.prizeNext', { won }) : t('pChal.prizeFirst', { what: challengeUnit(t, c.metric, step.target) })
  const progress = c.metric === 'sales' ? t('pHome.progressOf', { value: num(c.progress), target: egp(t, c.goal) }) : t('pHome.progressOf', { value: num(c.progress), target: challengeUnit(t, c.metric, c.goal) })
  return (
    <Link to={challengePath(c._id)} className="pc-row" aria-label={name}>
      <div className="min-w-0">
        <div className="pc-goal"><GoalSentence c={c} /></div>
        <div className="pc-name">{t('pChal.nameLine', { name, progress })}{c.spent && !done ? <> <Tag tone="gr">{t('pChal.spent')}</Tag></> : null}</div>
        <div className={cn('pc-ladder', multi && 'has-mk')}>
          {multi ? c.levels.map((l, i) => (
            <span key={i} className={cn('pc-mk', l.reached && 'hit', l.target >= top && 'last')} style={{ '--at': `${Math.min(100, (l.target / top) * 100)}%` } as React.CSSProperties}>
              {l.reached ? <span><Check size={12} strokeWidth={2.6} aria-hidden className="inline" /> {num(l.target)}</span> : num(l.target)}
            </span>
          )) : null}
          <div className="pc-bar" role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}><span style={{ width: `${Math.max(percent, started ? 2 : 0)}%` }} /></div>
          <div className="pc-under"><span>{left}</span>{done ? null : <span>{multi ? t('pChal.missingNext', { what: challengeUnit(t, c.metric, next) }) : t('pChal.missing', { what: challengeUnit(t, c.metric, next) })}</span>}</div>
        </div>
      </div>
      <div className="pc-prize">
        <span className={cn('pc-ic', REWARD_TINT[step.rewardType])}><RewardIcon type={step.rewardType} size={19} /></span>
        <div className="min-w-0"><b><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></b><small>{prizeLine}</small></div>
      </div>
    </Link>
  )
}
