// The list of challenges: each line opens its page, and shows who leads it now.
import { ChevronLeft, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminChallengePath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ChListItem, ChRemoved } from '../../../../types/partnerAdmin'
import { METRIC_ICON } from '../../../partners/challengeLook'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { useDateFmt } from '../hub/hooks'
import { IconTile, Pill } from '../hub/kit'
import { Faces } from '../people/shared'
import { MoreMenu, type MoreAction } from '../work/CampaignTop'
import { useChLabels } from './labels'
import { TimeLeft } from './shared'

/** The whole line is the link; what is inside it that can be pressed sits above it. */
const ROW = 'relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 border-t border-primary-text/10 px-4 py-4 transition-colors first:border-t-0 hover:bg-primary-text/[0.03] sm:px-5 lg:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_auto]'
const wholeRow = cn('rounded text-[15px] font-semibold text-primary-text after:absolute after:inset-0 hover:text-accent', focusRingClasses)

export function ChallengeRow({ c, busy, items }: { c: ChListItem; busy: boolean; items: MoreAction[] }) {
  const { t, name, unit, reward, num, money } = useChLabels()
  const date = useDateFmt()
  const Icon = METRIC_ICON[c.metric] ?? Trophy
  const first = c.levels[0]
  const last = c.levels[c.levels.length - 1]
  const when = [
    c.period === 'range' && c.startsAt && c.endsAt ? `${date(c.startsAt)} – ${date(c.endsAt)}` : t(`ch.periodRepeat.${c.period}`),
    c.audience === 'some' ? t('ch.manage.forSome', { count: c.partners?.length ?? 0 }) : null,
    c.hiddenFor > 0 ? t('ch.manage.hiddenFor', { count: c.hiddenFor }) : null,
  ].filter(Boolean)
  const limits = [
    c.budget?.cash != null ? t('work.budget.of', { used: money(c.used?.cash ?? 0), max: money(c.budget.cash) }) : '',
    c.budget?.points != null ? t('work.budget.of', { used: num(c.used?.points ?? 0), max: t('ch.reward.points', { value: num(c.budget.points) }) }) : '',
  ].filter(Boolean)
  const leaders = c.top3.map((p) => p.name.trim().split(/\s+/)[0]).join('، ')
  return (
    <li className={ROW}>
      <IconTile tone={c.status === 'running' ? 'accent' : 'neutral'}><Icon size={18} /></IconTile>
      <div className="min-w-0">
        <Link to={adminChallengePath(c._id)} className={wholeRow}>{name(c)}</Link>
        <p className="text-xs leading-5 text-secondary-text">
          {when.join(' · ')}
          {(c.status === 'running' || c.status === 'upcoming') && <> · <TimeLeft round={c.round} /></>}
        </p>
        {limits.length > 0 && <p className="flex flex-wrap items-center gap-1.5 text-xs leading-5 text-secondary-text">{t('work.nums.budget')}: {limits.join(' · ')} {c.spent && <Pill tone="warning">{t('work.budget.spent')}</Pill>}</p>}
        {c.approval?.state === 'returned' && <p className="text-xs leading-5 text-support-warning">{t('work.approval.returned')} {c.approval.note}</p>}
      </div>
      <p className="col-span-3 min-w-0 text-sm text-primary-text max-lg:order-1 lg:col-span-1">
        {c.levels.length === 1 ? (
          <><span className="text-secondary-text">{unit(c.metric, first.target)}:</span> <b className="font-medium">{reward(first)}</b></>
        ) : (
          <>
            <b className="font-medium">{t('ch.manage.steps', { count: c.levels.length })}</b>
            <span className="block text-xs text-secondary-text">{t('ch.manage.fromTo', { from: reward(first), to: reward(last) })}</span>
          </>
        )}
      </p>
      <div className="col-span-3 flex min-w-0 items-center gap-3 max-lg:order-1 lg:col-span-1">
        {c.top3.length > 0 && <Faces people={c.top3} />}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm text-primary-text">{leaders || t('ch.live.nobody')}</span>
          <span className="text-xs tabular-nums text-secondary-text">{t('ch.live.card', { joined: num(c.stats.joined), eligible: num(c.stats.eligible), reached: num(c.stats.reached) })}</span>
        </span>
      </div>
      <MoreMenu plain items={items} busy={busy} label={t('ch.manage.actionsFor', { name: name(c) })} />
    </li>
  )
}

/** One that was removed: only its results are left. */
export function RemovedRow({ c }: { c: ChRemoved }) {
  const { t, name, num } = useChLabels()
  const date = useDateFmt()
  const Icon = METRIC_ICON[c.metric] ?? Trophy
  return (
    <li className={ROW}>
      <IconTile tone="neutral"><Icon size={18} /></IconTile>
      <div className="min-w-0">
        <Link to={adminChallengePath(c._id, 'past')} className={wholeRow}>{name(c)}</Link>
        <p className="text-xs leading-5 text-secondary-text">{t(`ch.period.${c.period}`)} · {t('ch.page.archived')}</p>
      </div>
      <p className="col-span-3 text-sm text-secondary-text max-lg:order-1 lg:col-span-2">{t('ch.page.lastResult', { count: c.rounds, n: num(c.rounds), d: date(new Date(new Date(c.last).getTime() - 1).toISOString()) })}</p>
      <ChevronLeft size={16} aria-hidden className="me-2.5 text-primary-text/45 ltr:rotate-180" />
    </li>
  )
}
