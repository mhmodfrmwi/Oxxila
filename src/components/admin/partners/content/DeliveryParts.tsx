// Dialogs and small pieces for the deliveries page.
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import type { DeliveryState, ProblemInfo } from '../../../../types/partnerContentAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Dialog } from '../../ui/Dialog'
import { Pill } from '../hub/kit'
import { textArea } from '../work/helpers'
import { MediaThumb } from './parts'
import { useCT } from './helpers'

const TONE: Record<DeliveryState, 'neutral' | 'accent' | 'warning' | 'danger' | 'success'> = {
  waiting_product: 'neutral',
  due: 'accent',
  in_review: 'accent',
  changes: 'warning',
  done: 'success',
  late: 'danger',
  missed: 'danger',
  paused: 'warning',
  quit: 'danger',
  cancelled: 'neutral',
}
export function DeliveryStatePill({ state }: { state: DeliveryState }) {
  const { t } = useCT()
  return <Pill tone={TONE[state]}>{t(`content.dstate.${state}`)}</Pill>
}

export function CheckChip({ ok, label }: { ok: boolean | null; label: string }) {
  const { t } = useCT()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        ok === true && 'bg-support-success/10 text-support-success',
        ok === false && 'bg-support-error/10 text-support-error',
        ok === null && 'bg-primary-text/[0.06] text-primary-text/50',
      )}
      title={ok === null ? t('content.check.na') : undefined}
    >
      <span aria-hidden>{ok === true ? '✓' : ok === false ? '✗' : '–'}</span> {label}
    </span>
  )
}

export function ExtendDialog({ open, busy, defaultDays, onClose, onSubmit }: { open: boolean; busy?: boolean; defaultDays: number; onClose: () => void; onSubmit: (days: number, note: string) => void }) {
  const { t } = useCT()
  const [days, setDays] = useState(String(defaultDays))
  const [note, setNote] = useState('')
  const n = Number(days)
  const ok = Number.isInteger(n) && n >= 1 && n <= 30
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t('content.deliv.extendTitle')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton disabled={!ok} loading={busy} onClick={() => onSubmit(n, note.trim())}>{t('content.deliv.extendConfirm', { n: ok ? n : '' })}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <AdminField label={t('content.deliv.extendDays')} help={t('content.deliv.extendHelp')} error={ok ? null : t('content.deliv.extendBad')}>
          {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} type="number" min={1} max={30} className={adminInputClass} value={days} onChange={(e) => setDays(e.target.value)} />}
        </AdminField>
        <AdminField label={t('content.deliv.extendNote')}>
          {({ id }) => <textarea id={id} className={textArea} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />}
        </AdminField>
      </div>
    </Dialog>
  )
}

export function ProblemInfoBox({ problem }: { problem: ProblemInfo }) {
  const { t, date } = useCT()
  const photo = problem.photo && typeof problem.photo === 'object' ? { _id: problem.photo._id, url: problem.photo.url, mime: 'image/jpeg', size: 0, name: '' } : null
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-support-error/25 bg-support-error/[0.06] p-3">
      <p className="text-sm font-semibold text-primary-text">{t(`content.problem.kind_${problem.kind}`)} <span className="text-xs font-normal text-primary-text/50">· {date(problem.at, true)}</span></p>
      {problem.note && <p className="text-sm text-primary-text/80">{problem.note}</p>}
      {photo && <MediaThumb file={photo} alt={t('content.problem.photo')} className="h-28 w-28" />}
    </div>
  )
}

export function ProblemDialog({ open, problem, busy, onClose, onSubmit }: { open: boolean; problem: ProblemInfo | null; busy?: string | null; onClose: () => void; onSubmit: (action: 'resend' | 'cancel', note: string) => void }) {
  const { t } = useCT()
  const [note, setNote] = useState('')
  const ok = note.trim().length >= 2
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title={t('content.problem.answerTitle')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton variant="danger" disabled={!ok} loading={busy === 'cancel'} onClick={() => onSubmit('cancel', note.trim())}>{t('content.problem.cancel')}</AdminButton>
          <AdminButton disabled={!ok} loading={busy === 'resend'} onClick={() => onSubmit('resend', note.trim())}>{t('content.problem.resend')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {problem && <ProblemInfoBox problem={problem} />}
        <p className="text-xs text-primary-text/60">{t('content.problem.help')}</p>
        <AdminField label={t('content.problem.note')}>
          {({ id }) => <textarea id={id} className={textArea} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
        </AdminField>
      </div>
    </Dialog>
  )
}
