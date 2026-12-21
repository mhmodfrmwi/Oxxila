// Small helpers and pieces shared by the admin challenge pages.
import { Download, Loader2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { downloadRoundExcel } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { ChPartnerStatus, ChPeriod, ChRewards, ChRoundInfo, ChStats } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Pill, StatusBadge, type StatusTone } from '../hub/kit'
import { errMsg, useNumFmt, usePT } from '../hub/hooks'
import { useChLabels } from './labels'

export function PeriodPill({ period }: { period: ChPeriod }) {
  const { t } = usePT()
  return <Pill tone="accent">{t(`ch.period.${period}`)}</Pill>
}

export function PartnerStatePill({ status, levelsReached, levels }: { status: ChPartnerStatus; levelsReached: number; levels?: number }) {
  const { t } = usePT()
  const tone = { reached: 'ok', close: 'warn', started: 'info', notStarted: 'neutral' }[status] as StatusTone
  const label =
    status === 'reached' && levels && levels > 1 ? t('ch.state.reachedOf', { n: levelsReached, total: levels }) : t(`ch.state.${status}`)
  return <StatusBadge tone={tone}>{label}</StatusBadge>
}

/** Time left, counted down in the browser from the seconds the server sent. */
export function TimeLeft({ round, className }: { round: Pick<ChRoundInfo, 'secondsLeft' | 'upcoming' | 'ended'>; className?: string }) {
  const { t } = usePT()
  const [secs, setSecs] = useState(round.secondsLeft)
  useEffect(() => {
    setSecs(round.secondsLeft)
    const id = window.setInterval(() => setSecs((s) => Math.max(0, s - 30)), 30000)
    return () => window.clearInterval(id)
  }, [round.secondsLeft])
  if (round.ended) return <span className={className}>{t('ch.time.ended')}</span>
  const d = Math.floor(secs / 86400)
  const h = Math.floor((secs % 86400) / 3600)
  const m = Math.max(1, Math.floor((secs % 3600) / 60))
  const text = d >= 1 ? t('ch.time.days', { count: d }) : h >= 1 ? t('ch.time.hours', { count: h }) : t('ch.time.minutes', { count: m })
  return <span className={className}>{t(round.upcoming ? 'ch.time.startsIn' : 'ch.time.left', { time: text })}</span>
}

export function StatTile({
  label,
  value,
  hint,
  active,
  onClick,
  tone = 'neutral',
}: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  active?: boolean
  onClick?: () => void
  tone?: 'neutral' | 'success' | 'warning' | 'accent'
}) {
  const color = { neutral: 'text-primary-text', success: 'text-support-success', warning: 'text-support-warning', accent: 'text-accent' }[tone]
  const body = (
    <>
      <span className="text-xs text-primary-text/55">{label}</span>
      <span className={cn('text-2xl font-bold tabular-nums', color)}>{value}</span>
      {hint && <span className="text-xs text-primary-text/45">{hint}</span>}
    </>
  )
  const cls = cn(
    'flex min-w-0 flex-col gap-1 rounded-2xl border p-4 text-start transition-colors',
    active ? 'border-accent/60 bg-accent/[0.08]' : 'border-primary-text/10 bg-primary-text/[0.03]',
    onClick && 'cursor-pointer hover:border-accent/40',
  )
  return onClick ? (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(cls, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/** The four counts of a round: joined, reached, close, not started. */
export function StatsGrid({ stats, filter, onFilter }: { stats: ChStats; filter?: string; onFilter?: (f: 'joined' | 'reached' | 'close' | 'notStarted') => void }) {
  const { t } = usePT()
  const num = useNumFmt()
  const f = (k: 'joined' | 'reached' | 'close' | 'notStarted') => (onFilter ? () => onFilter(k) : undefined)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label={t('ch.stats.joined')} value={num(stats.joined)} hint={t('ch.stats.ofEligible', { count: num(stats.eligible) })} active={filter === 'joined'} onClick={f('joined')} />
      <StatTile label={t('ch.stats.reached')} value={num(stats.reached)} hint={t('ch.stats.reachedHint')} tone="success" active={filter === 'reached'} onClick={f('reached')} />
      <StatTile label={t('ch.stats.close')} value={num(stats.close)} hint={t('ch.stats.closeHint')} tone="warning" active={filter === 'close'} onClick={f('close')} />
      <StatTile label={t('ch.stats.notStarted')} value={num(stats.notStarted)} hint={t('ch.stats.notStartedHint')} active={filter === 'notStarted'} onClick={f('notStarted')} />
    </div>
  )
}

/** "Rewards so far" facts. Cash and points are only there for people allowed to see money. */
export function RewardsFacts({ rewards, className }: { rewards: ChRewards; className?: string }) {
  const { t, money, num } = useChLabels()
  const items: [string, string][] = [
    [t('ch.rewards.winners'), num(rewards.winners)],
    [t('ch.rewards.awards'), num(rewards.awards)],
    [t('ch.rewards.pending'), num(rewards.pending)],
    [t('ch.rewards.confirmed'), num(rewards.confirmed)],
  ]
  if (rewards.boosts) items.push([t('ch.rewards.boosts'), num(rewards.boosts)])
  if (rewards.cash !== undefined) items.push([t('ch.rewards.cash'), money(rewards.cash)])
  if (rewards.points !== undefined) items.push([t('ch.rewards.points'), num(rewards.points)])
  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3', className)}>
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5">
          <dt className="text-xs text-primary-text/50">{k}</dt>
          <dd className="text-sm font-semibold tabular-nums text-primary-text">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ProgressBar({ percent, tone }: { percent: number; tone?: ChPartnerStatus }) {
  const color = tone === 'reached' ? 'bg-support-success' : tone === 'close' ? 'bg-support-warning' : 'bg-accent'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary-text/10" role="presentation">
      <div className={cn('h-full rounded-full transition-[width]', color)} style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </div>
  )
}

export function ExcelButton({ id, size = 'md', iconOnly }: { id: string; size?: 'sm' | 'md'; iconOnly?: boolean }) {
  const { t } = usePT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true)
    try {
      await downloadRoundExcel(id)
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AdminButton variant="secondary" size={size} disabled={busy} onClick={() => void go()} aria-label={iconOnly ? t('ch.excel') : undefined} title={iconOnly ? t('ch.excel') : undefined}>
      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Download size={14} aria-hidden />}
      {!iconOnly && t('ch.excel')}
    </AdminButton>
  )
}
