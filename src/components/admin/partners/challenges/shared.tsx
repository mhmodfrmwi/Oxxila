// Small helpers and pieces shared by the admin challenge pages.
import { Download, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadRoundExcel } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { ChPartnerStatus, ChRoundInfo } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { StatusBadge, type StatusTone } from '../hub/kit'
import { errMsg, usePT } from '../hub/hooks'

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
