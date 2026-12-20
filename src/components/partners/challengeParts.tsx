// Pieces of the challenges pages: the card, the countdown, the reward line and the "you won" dialog.
import { CalendarClock, Check, Gift, Trophy, Zap, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { ChallengeItem, ChallengeState, ChallengeWin, RewardType } from '../../types/partnerDash'
import { challengeName, challengeUnit, challengePath, dayLabel, rewardText, timeLeft } from '../../utils/partnerDash'
import { useSecondsLeft } from './useSecondsLeft'
import { Meter, PButton, PDialog, Tag } from './ui'

const REWARD_ICON: Record<RewardType, LucideIcon> = { cash: Gift, boost: Zap, points: Trophy }
export const RewardIcon = ({ type, size = 18 }: { type: RewardType; size?: number }) => {
  const Icon = REWARD_ICON[type]
  return <Icon size={size} strokeWidth={1.7} aria-hidden />
}

const STATE_TONE: Record<ChallengeState, 'ok' | 'wa' | 'gr' | undefined> = { running: undefined, close: 'wa', done: 'ok', notStarted: 'gr', upcoming: 'gr' }
export function StateTag({ state }: { state: ChallengeState }) {
  const { t } = useTranslation('hub')
  return <Tag tone={STATE_TONE[state]}>{t(`pChal.state.${state}`)}</Tag>
}

/** The line under a challenge name: when it ends, or when it starts. */
export function TimeLine({ c, className }: { c: ChallengeItem; className?: string }) {
  const { t, i18n } = useTranslation('hub')
  const left = useSecondsLeft(c.secondsLeft)
  const text = c.upcoming && c.startsAt ? t('pChal.starts', { date: dayLabel(c.startsAt, i18n.language) }) : timeLeft(t, left)
  return <span className={cn('inline-flex items-center gap-1.5', className)}><CalendarClock size={15} strokeWidth={1.7} aria-hidden />{text}</span>
}

export function ChallengeCard({ c }: { c: ChallengeItem }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const done = c.state === 'done'
  return (
    <Link to={challengePath(c._id)} className="pp-card pp-ch block" aria-label={challengeName(c, lang)}>
      <div className="flex items-start gap-3">
        <span className={cn('pp-ic flex-none', done && 'on')}><Trophy size={21} strokeWidth={1.7} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] leading-[1.5] font-semibold">{challengeName(c, lang)}</h3>
          <div className="pp-m pp-s flex flex-wrap items-center gap-x-3"><TimeLine c={c} />{c.exclusive ? <span>{t('pChal.exclusive')}</span> : null}</div>
        </div>
        <StateTag state={c.state} />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="pp-m pp-s">{t('pChal.period.' + c.period)}{c.levels.length > 1 ? ` · ${t('pChal.levelOf', { n: Math.min(c.levelsReached + 1, c.levels.length), total: c.levels.length })}` : ''}</div>
          <div className="text-[19px] font-semibold text-[var(--pp-ok)]"><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></div>
        </div>
        <div className="text-end text-[13px]">
          <b dir="ltr">{done ? c.progress : `${c.progress} / ${c.goal}`}</b>
          <div className="pp-m pp-s">{done ? t('pChal.state.done') : t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</div>
        </div>
      </div>
      <div className="mt-2.5"><Meter percent={done ? 100 : c.percent} label={challengeName(c, lang)} /></div>
    </Link>
  )
}

/** "You won": shown once, then closed for good with POST /seen. Cash and points may still be on the way. */
export function WinDialog({ win, onClose, onSee }: { win: { count: number; latest: ChallengeWin }; onClose: () => void; onSee: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const w = win.latest
  const reward = rewardText(t, w.rewardType, w.value)
  const note = w.rewardType === 'boost' ? t('pChal.winNote.boost', { date: dayLabel(w.periodEnd, i18n.language) }) : t(`pChal.winNote.${w.rewardType}.${w.status}`)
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
        {w.levelCount > 1 ? <Tag>{t('pChal.levelOf', { n: w.level, total: w.levelCount })}</Tag> : null}
      </div>
      <p className="mt-3.5 flex items-start gap-2"><Check size={18} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 shrink-0" /><span>{note}</span></p>
      {win.count > 1 ? <p className="pp-m mt-2">{t('pChal.winMore', { count: win.count - 1 })}</p> : null}
          </PDialog>
  )
}
