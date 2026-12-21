// Where the application stands: waiting, or not accepted this time, with what was sent.
import { Check, Hourglass, Lightbulb, Pause, PenLine, X, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import type { PartnerHubState } from '../../../types/partnerHub'
import { formatDay } from '../../../utils/partnerHub'
import { Box, Pill, StateCard } from './parts'

type Application = NonNullable<PartnerHubState['application']>
type StepState = 'done' | 'now' | 'no' | 'later'

export function ApplicationTracker({ application, reviewDays, reapplyDays, onEdit }: {
  application: Application
  reviewDays: number
  reapplyDays: number
  onEdit: () => void
}) {
  const { t, i18n } = useTranslation('hub')
  const waiting = application.status === 'pending'
  const steps: [string, StepState][] = waiting
    ? [[t('track.steps.sent'), 'done'], [t('track.steps.review'), 'now'], [t('track.steps.answer'), 'later'], [t('track.steps.start'), 'later']]
    : [[t('track.steps.sent'), 'done'], [t('track.steps.review'), 'done'], [t('track.steps.no'), 'no'], [t('track.steps.start'), 'later']]

  return (
    <div className="flex flex-col gap-4">
      {waiting ? (
        <StateCard icon={Hourglass} title={t('track.pendingTitle')}>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-secondary-text">
            {t('track.pendingText', { date: formatDay(application.createdAt, i18n.language, { day: 'numeric', month: 'long' }), days: reviewDays })}
          </p>
          <Stepper steps={steps} />
        </StateCard>
      ) : (
        <StateCard icon={XCircle} tone="bad" title={t('track.rejectedTitle')}>
          {application.rejectReason ? <p className="mx-auto mt-2 max-w-md text-sm leading-7 whitespace-pre-line text-secondary-text">{application.rejectReason}</p> : null}
          {application.reapplyAt ? (
            <p className="mt-3 text-sm font-semibold text-primary-text">{t('track.againOn', { date: formatDay(application.reapplyAt, i18n.language) })}</p>
          ) : null}
          <Stepper steps={steps} />
        </StateCard>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Details application={application} onEdit={waiting ? onEdit : undefined} />
        {waiting ? (
          <Box title={t('track.statesTitle')}>
            <ul className="flex flex-col gap-3.5 py-1">
              <li className="flex flex-wrap items-center gap-2.5 text-[13px] text-secondary-text">
                <Pill icon={X} tone="bad">{t('track.states.rejected')}</Pill>
                {t('track.states.rejectedText', { days: reapplyDays })}
              </li>
              <li className="flex flex-wrap items-center gap-2.5 text-[13px] text-secondary-text">
                <Pill icon={Pause} tone="muted">{t('track.states.paused')}</Pill>
                {t('track.states.pausedText')}
              </li>
              <li className="flex flex-wrap items-center gap-2.5 text-[13px] text-secondary-text">
                <Pill icon={Check} tone="ok">{t('track.states.approved')}</Pill>
                {t('track.states.approvedText')}
              </li>
            </ul>
          </Box>
        ) : application.rejectTip ? (
          <Box title={t('track.tipTitle')}>
            <p className="flex gap-2.5 text-sm leading-7 whitespace-pre-line text-primary-text">
              <Lightbulb size={18} className="mt-1 shrink-0 text-support-warning" aria-hidden />
              {application.rejectTip}
            </p>
          </Box>
        ) : null}
      </div>
    </div>
  )
}

function Stepper({ steps }: { steps: [string, StepState][] }) {
  return (
    <ol className="mx-auto mt-7 grid max-w-xl grid-cols-4">
      {steps.map(([label, state], i) => (
        <li key={label} className="relative flex flex-col items-center gap-2" aria-current={state === 'now' ? 'step' : undefined}>
          {i > 0 ? (
            <span
              aria-hidden
              className={cn('absolute top-[13px] -start-1/2 h-0.5 w-full', state === 'later' ? 'bg-border-subtle' : state === 'no' ? 'bg-support-error/50' : 'bg-accent')}
            />
          ) : null}
          <span
            className={cn(
              'relative z-10 flex size-7 items-center justify-center rounded-full text-xs font-semibold',
              state === 'done' && 'bg-accent text-on-emphasis',
              state === 'now' && 'border-2 border-accent bg-card text-accent',
              state === 'no' && 'bg-support-error text-on-emphasis',
              state === 'later' && 'border border-border-subtle bg-surface-muted text-secondary-text',
            )}
          >
            {state === 'done' ? <Check size={15} strokeWidth={2.6} aria-hidden /> : state === 'no' ? <X size={15} strokeWidth={2.6} aria-hidden /> : i + 1}
          </span>
          <span className={cn('text-xs', state === 'now' ? 'font-semibold text-accent' : state === 'no' ? 'font-semibold text-support-error' : 'text-secondary-text')}>{label}</span>
        </li>
      ))}
    </ol>
  )
}

function Details({ application, onEdit }: { application: Application; onEdit?: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const arabic = i18n.language.startsWith('ar')
  const a = application.answers
  const rows: [string, string, boolean?][] = [
    [t('track.rows.interests'), (a.interests ?? []).map((id) => t(`apply.interests.${id}`)).join(arabic ? '، ' : ', ')],
    [t('track.rows.instagram'), a.instagram, true],
    [t('track.rows.facebook'), a.facebook, true],
    [t('track.rows.tiktok'), a.tiktok, true],
    [t('track.rows.governorate'), [a.governorate, a.area].filter(Boolean).join(arabic ? '، ' : ', ')],
    [t('track.rows.whatsapp'), a.whatsapp, true],
  ]
  return (
    <Box title={t('track.detailsTitle')}>
      <dl>
        {rows.filter(([, value]) => value).map(([label, value, ltr]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border-subtle py-3 last:border-b-0">
            <dt className="shrink-0 text-[13px] text-secondary-text">{label}</dt>
            <dd className="min-w-0 truncate text-end text-sm text-primary-text" dir={ltr ? 'ltr' : undefined} title={value}>{value}</dd>
          </div>
        ))}
      </dl>
      {onEdit ? (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-2 rounded-[var(--pp-r2,14px)] border border-border-subtle bg-card px-4 py-2.5 text-sm font-semibold text-primary-text transition-colors hover:border-accent/60"
          >
            <PenLine size={15} aria-hidden />
            {t('track.edit')}
          </button>
        </div>
      ) : null}
    </Box>
  )
}
