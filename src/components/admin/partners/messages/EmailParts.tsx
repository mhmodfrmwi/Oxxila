// What happened to partner emails: the state of one email, the report, and the addresses that need fixing.
import { Loader2, RotateCw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { listBadAddresses, listEmails, setContactEmail } from '../../../../api/partnerEmails'
import { useToast } from '../../../../context/ToastContext'
import { ApiError } from '../../../../lib/api'
import type { BadAddress, EmailRow, EmailState, EmailStatus } from '../../../../types/partnerEmails'
import { AdminButton } from '../../ui/AdminButton'
import { adminInputClass } from '../../ui/adminInputStyles'
import { useResendFailed } from './useResendFailed'
import { errMsg, useApi, useDateFmt, useNumFmt, usePT } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard, Segmented } from '../hub/kit'

const TONE = { delivered: 'success', failed: 'danger', pending: 'warning' } as const

/** Delivered, waiting or failed, with the reason under it and the server's own words one click away. */
export function EmailStateView({ email }: { email: EmailState }) {
  const { t } = usePT()
  const reason = email.status === 'delivered' ? '' : email.code ? t(`emails.reason.${email.code}`, { defaultValue: t('emails.reason.OTHER') }) : ''
  return (
    <span className="flex min-w-0 flex-col items-start gap-1 text-xs text-primary-text/70">
      <Pill tone={TONE[email.status]}>{t(`emails.${email.status}`)}</Pill>
      {reason && <span>{reason}</span>}
      {reason && email.detail && (
        <details>
          <summary className="cursor-pointer text-accent">{t('emails.serverSaid')}</summary>
          <span dir="ltr" className="mt-1 block text-start [overflow-wrap:anywhere]">{email.detail}</span>
        </details>
      )}
    </span>
  )
}

/** Every partner email, newest first. `version` changes when something was sent, to read again. */
export function EmailReport({ canSend, version }: { canSend: boolean; version: number }) {
  const { t } = usePT()
  const num = useNumFmt()
  const date = useDateFmt()
  const [status, setStatus] = useState<EmailStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi((signal) => listEmails({ page, ...(status === 'all' ? {} : { status }) }, signal), [page, status, version])
  const { busy, resend } = useResendFailed(reload)
  const counts = data?.counts
  const label = (key: EmailStatus) => (counts ? `${t(`emails.${key}`)} · ${num(counts[key])}` : t(`emails.${key}`))
  const typeOf = (row: EmailRow) => t(`emails.type.${row.type}`, { defaultValue: t('emails.type.other') })

  return (
    <SectionCard title={t('emails.title')} subtitle={t('emails.subtitle')}>
      <div className="mb-3 flex items-center gap-2 overflow-x-auto">
        <Segmented<EmailStatus | 'all'>
          value={status} label={t('emails.title')} onChange={(v) => { setStatus(v); setPage(1) }}
          options={[{ value: 'all', label: t('emails.all') }, { value: 'delivered', label: label('delivered') }, { value: 'pending', label: label('pending') }, { value: 'failed', label: label('failed') }]}
        />
        <button type="button" onClick={reload} aria-label={t('emails.refresh')} className="rounded-xl p-2 text-primary-text/60 hover:text-accent"><RotateCw size={15} aria-hidden /></button>
      </div>
      {!data ? (error && !loading ? <ErrorBlock onRetry={reload} /> : <LoadingBlock />) : data.rows.length === 0 ? (
        <p className="py-4 text-sm text-primary-text/60">{t('emails.empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-primary-text/10">
          {data.rows.map((row) => (
            <li key={row._id} className="grid gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-start sm:gap-4">
              <span className="min-w-0">
                {row.partner ? <PartnerLink id={row.partner._id} name={row.partner.name} /> : <b>{t('emails.team')}</b>}
                <span dir="ltr" className="block truncate text-start text-xs text-primary-text/60">{row.to || '—'}</span>
                <span className="block truncate text-xs text-primary-text/60">{typeOf(row)} · {row.subject}</span>
              </span>
              <EmailStateView email={row} />
              <span className="flex flex-col items-start gap-1 text-xs text-primary-text/60 sm:items-end">
                {date(row.doneAt ?? row.sentAt ?? row.createdAt, true)}
                {canSend && row.status === 'failed' && (
                  <button type="button" disabled={busy !== null} onClick={() => void resend(row._id, { ids: [row._id] })} className="font-medium text-accent hover:underline disabled:opacity-50">{t('emails.resendOne')}</button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {data && data.pages > 1 && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <AdminButton variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('emails.prev')}</AdminButton>
          <span className="text-primary-text/60">{t('emails.page', { page: num(page), pages: num(data.pages) })}</span>
          <AdminButton variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('emails.next')}</AdminButton>
        </div>
      )}
    </SectionCard>
  )
}

/** Partners whose email is missing, wrong, bouncing or shared, each with a field to fix it. */
export function AddressesToFix({ canEdit }: { canEdit: boolean }) {
  const { t } = usePT()
  const { data, loading, error, reload } = useApi((signal) => listBadAddresses(signal), [])
  return (
    <SectionCard title={t('emails.addr.title')} subtitle={t('emails.addr.subtitle')}>
      {!data ? (error && !loading ? <ErrorBlock onRetry={reload} /> : <LoadingBlock />) : data.rows.length === 0 ? (
        <p className="text-sm text-primary-text/70">{t('emails.addr.ok')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-primary-text/10">
          {data.rows.map((row) => <AddressRow key={`${row._id}${row.email}`} row={row} canEdit={canEdit} onSaved={reload} />)}
        </ul>
      )}
    </SectionCard>
  )
}

function AddressRow({ row, canEdit, onSaved }: { row: BadAddress; canEdit: boolean; onSaved: () => void }) {
  const { t } = usePT()
  const toast = useToast()
  const [value, setValue] = useState(row.suggestion ?? '')
  const [shared, setShared] = useState(false)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem('')
    try {
      await setContactEmail(row._id, value, shared)
      toast.success(t('emails.addr.saved'))
      onSaved()
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      if (code === 'EMAIL_TAKEN') setShared(true)
      setProblem(
        code === 'EMAIL_TAKEN' ? t('emails.addr.shared')
          : code === 'EMAIL_TYPO' ? t('emails.addr.typo', { email: String((e as ApiError).details?.suggestion ?? '') })
            : code === 'EMAIL_BAD' ? t('emails.addr.bad') : errMsg(e) ?? t('common.failed'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex flex-col gap-2 py-3 text-sm">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <PartnerLink id={row._id} name={row.name} />
        <span dir="ltr" className="text-xs text-primary-text/60">{row.email || '—'}</span>
      </span>
      {row.codes.map((code) => (
        <span key={code} className="text-xs text-primary-text/75">
          {code === 'DUPLICATE' ? t('emails.addr.DUPLICATE', { names: row.sharedWith.map((p) => `${p.name} (${p.code})`).join('، ') }) : t(`emails.reason.${code}`)}
        </span>
      ))}
      {canEdit && (
        <form onSubmit={(e) => void save(e)} noValidate className="flex gap-2">
          <input
            type="email" dir="ltr" value={value} aria-label={t('emails.addr.new')} placeholder={t('emails.addr.new')} aria-invalid={Boolean(problem) || undefined}
            onChange={(e) => { setValue(e.target.value); setShared(false); setProblem('') }} className={adminInputClass}
          />
          <AdminButton type="submit" variant="secondary" disabled={busy || !value.trim()}>{busy && <Loader2 size={14} className="animate-spin" aria-hidden />}{t('emails.addr.save')}</AdminButton>
        </form>
      )}
      {problem && <p role="alert" className="text-xs font-medium text-support-error">{problem}</p>}
    </li>
  )
}
