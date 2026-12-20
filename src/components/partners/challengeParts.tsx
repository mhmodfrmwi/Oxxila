// Pieces of the challenges pages: the card, the countdown, the reward line and the "you won" dialog.
import { CalendarClock, Check, Gift, Trophy, Zap, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { ChallengeItem, ChallengeState, ChallengeWin, RewardType } from '../../types/partnerDash'
import { challengeName, challengeUnit, challengePath, dayLabel, lastDayLabel, num, rewardText, timeLeft } from '../../utils/partnerDash'
import { useSecondsLeft } from './useSecondsLeft'
import { Art } from './art'
import { METRIC_ICON, periodArt, periodTone } from './challengeLook'
import { Ring } from './dashParts'
import { PButton, PDialog, Tag } from './ui'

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

/** A challenge in its colour. `wide` is for a card that takes the whole row. */
export function ChallengeCard({ c, wide }: { c: ChallengeItem; wide?: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const done = c.state === 'done'
  const Icon = METRIC_ICON[c.metric] ?? METRIC_ICON.orders
  const name = challengeName(c, lang)
  return (
    <Link to={challengePath(c._id)} className={cn('pp-cc h-full', periodTone(c.period), wide && 'wide')} aria-label={name}>
      <div className="pp-cc-top">
        <span className="pp-ti"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
        <div className="min-w-0">
          <span className="text-[12px] font-semibold">{t(`pChal.period.${c.period}`)}{c.exclusive ? ` · ${t('pChal.exclusive')}` : ''}</span>
          <h3 className="text-[15.5px] leading-[1.45] font-semibold">{name}</h3>
          <TimeLine c={c} className="text-[12.5px]" />
        </div>
        <Art name={periodArt(c.period)} size={wide ? 104 : 78} className="art" />
      </div>
      <div className="pp-cc-b">
        <Ring percent={done ? 100 : c.percent} size={62}>{done ? <Check size={24} strokeWidth={2.6} aria-hidden className="text-[var(--t)]" /> : `${Math.round(c.percent)}%`}</Ring>
        <div className="min-w-0 flex-1">
          <b className="block font-semibold">{done ? challengeUnit(t, c.metric, c.progress) : t('pHome.progressOf', { value: num(c.progress), target: challengeUnit(t, c.metric, c.goal) })}</b>
          {c.state === 'running' || c.state === 'close' ? <span className="pp-m pp-s block">{t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</span> : <StateTag state={c.state} single={c.levels.length === 1} />}
          {c.levels.length > 1 ? <span className="pp-m pp-s block">{t('pChal.levelOf', { n: Math.min(c.levelsReached + 1, c.levels.length), total: c.levels.length })}</span> : null}
          {wide ? <span className="mt-2.5 block max-w-[420px]"><Progress c={c} label={name} /></span> : null}
        </div>
        <div className="flex-none text-end">
          <div className="pp-m mb-1 text-xs">{t('pChal.reward')}</div>
          <span className="pp-pill t-ok"><RewardIcon type={step.rewardType} size={15} /><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></span>
        </div>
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
      <p className="mt-3.5 flex items-start gap-2"><Check size={18} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 shrink-0" /><span>{note}</span></p>
      {win.count > 1 ? <p className="pp-m mt-2">{t('pChal.winMore', { count: win.count - 1 })}</p> : null}
          </PDialog>
  )
}
