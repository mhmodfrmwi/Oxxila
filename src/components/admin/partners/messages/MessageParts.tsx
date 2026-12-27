// Pieces of the admin messages page: the preview card, the "who" dialog, and the sent message drawer.
import { Check, Loader2, Pin, RotateCw } from 'lucide-react'
import { useState } from 'react'
import { getMessage, resendUnreadMessage } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { ApiResponse } from '../../../../lib/api'
import type { MessageButton, MessageDetail } from '../../../../types/partnerAdmin'
import { EmailStateView } from './EmailParts'
import { useResendFailed } from './useResendFailed'
import { AdminButton } from '../../ui/AdminButton'
import { AdminInitialsAvatar } from '../../ui/AdminInitialsAvatar'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { Dialog } from '../../ui/Dialog'
import { Drawer } from '../../ui/Drawer'
import { errMsg, useApi, useDateFmt, useNumFmt, usePT } from '../hub/hooks'
import { LoadingBlock, Pill } from '../hub/kit'

type Who = { _id: string; name: string; avatar?: string | null }

/** Fills {الاسم} (first name) and {الكود} the way the server does, for the preview only. */
const fillMessage = (text: string, name: string, code: string) => text.replace(/\{\s*(?:الاسم|name)\s*\}/gi, () => name.trim().split(/\s+/)[0] ?? '').replace(/\{\s*(?:الكود|code)\s*\}/gi, () => code)

/** The photo, or the first letter when there is none or it does not load. */
function Face({ person }: { person: Who }) {
  const [broken, setBroken] = useState(false)
  if (person.avatar && !broken) return <img src={person.avatar} alt="" className="size-8 rounded-full object-cover" onError={() => setBroken(true)} />
  return <AdminInitialsAvatar initials={(person.name.trim()[0] ?? '').toUpperCase()} />
}

/** A few round faces side by side, the rest as "+N". */
export function AvatarStack({ people, total }: { people: Who[]; total: number }) {
  const num = useNumFmt()
  const shown = people.slice(0, 5)
  const more = total - shown.length
  if (!shown.length) return null
  return (
    <span className="flex items-center" aria-hidden>
      {shown.map((p, i) => (
        <span key={p._id} className={cn('inline-flex rounded-full bg-card ring-2 ring-card', i > 0 && '-ms-1.5')}>
          <Face person={p} />
        </span>
      ))}
      {more > 0 && <span className="-ms-1.5 inline-flex size-8 items-center justify-center rounded-full bg-surface-muted text-[0.6875rem] font-semibold text-primary-text/70 ring-2 ring-card">+{num(more)}</span>}
    </span>
  )
}

/** The whole list of who gets the message. */
export function RecipientsDialog({ open, onClose, people, title }: { open: boolean; onClose: () => void; /** Instead of "will reach …". */ title?: string; people: { _id: string; name: string; code: string }[] }) {
  const { t } = usePT()
  return (
    <Dialog open={open} onClose={onClose} title={title ?? t('messages.whoTitle', { count: people.length })} size="sm">
      <ul className="flex max-h-[60vh] flex-col divide-y divide-primary-text/10 overflow-y-auto">
        {people.map((p) => (
          <li key={p._id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 truncate">{p.name}</span>
            <span dir="ltr" className="text-xs text-primary-text/50">{p.code}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

/** The message as the partner will see it. */
export function MessagePreviewCard({ title, body, button, important, name, code }: { title: string; body: string; button: MessageButton | null; important: boolean; name: string; code: string }) {
  const { t } = usePT()
  const empty = !title.trim() && !body.trim()
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-primary-text/60">{t('messages.previewHint', { name })}</span>
      <article className="rounded-2xl border border-primary-text/10 bg-primary-text/[0.03] p-4">
        {empty ? (
          <p className="text-sm text-primary-text/45">{t('messages.previewEmpty')}</p>
        ) : (
          <>
            <div className="mb-2 flex items-center gap-2 text-xs text-primary-text/55">
              {important && <Pin size={13} aria-hidden className="text-accent" />}
              <span>{t('messages.fromTeam')}</span>
            </div>
            {title.trim() && <h3 className="mb-1 break-words text-base font-semibold text-primary-text">{fillMessage(title, name, code)}</h3>}
            <p className="whitespace-pre-line break-words text-sm leading-7 text-primary-text/80">{fillMessage(body, name, code)}</p>
            {button && <span className="mt-3 inline-flex h-9 items-center rounded-xl bg-accent px-4 text-sm font-medium text-on-emphasis">{button.label}</span>}
          </>
        )}
      </article>
    </div>
  )
}

/** A sent message in full: who read it, who did not, and a way to nudge the ones who did not. */
export function MessageDrawer({ batch, onClose, onChanged, canSend }: { batch: string | null; onClose: () => void; onChanged: () => void; canSend: boolean }) {
  const { t } = usePT()
  const date = useDateFmt()
  const num = useNumFmt()
  const toast = useToast()
  const detail = useApi(
    (signal) => (batch ? getMessage(batch, signal) : Promise.resolve({ success: true, message: '' } as ApiResponse<MessageDetail>)),
    [batch],
  )
  const [confirm, setConfirm] = useState(false)
  const [email, setEmail] = useState(false)
  const [busy, setBusy] = useState(false)
  const d = batch ? detail.data : null
  const read = d?.recipients.filter((r) => r.readAt) ?? []
  const unread = d?.recipients.filter((r) => !r.readAt) ?? []
  const emails = d?.recipients.filter((r) => r.email) ?? []
  const failed = emails.filter((r) => r.email?.status === 'failed')
  const count = (status: string) => num(emails.filter((r) => r.email?.status === status).length)
  const again = useResendFailed(() => { detail.reload(); onChanged() })

  async function resend() {
    if (!batch) return
    setBusy(true)
    try {
      const r = await resendUnreadMessage(batch, email)
      toast.success(t('messages.resent', { count: r.data?.recipients ?? 0 }))
      setConfirm(false)
      setEmail(false)
      detail.reload()
      onChanged()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const list = (rows: typeof read, tone: 'ok' | 'wait') => (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-primary-text">{t(tone === 'ok' ? 'messages.didRead' : 'messages.didNotRead', { count: num(rows.length) })}</h4>
      {rows.length === 0 ? <p className="text-xs text-primary-text/45">—</p> : (
        <ul className="flex flex-col divide-y divide-primary-text/10 rounded-xl border border-primary-text/10 px-3">
          {rows.map((p) => (
            <li key={p._id} className="flex items-start justify-between gap-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                {tone === 'ok' && <Check size={14} aria-hidden className="text-support-success" />}
                <span className="truncate">{p.name}</span>
              </span>
              <span className="flex min-w-0 flex-col items-end gap-1 text-xs text-primary-text/50">
                <span dir="ltr">{p.code}</span>
                {p.readAt && <span>{date(p.readAt, true)}</span>}
                {p.email && <EmailStateView email={p.email} />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <>
      <Drawer
        open={Boolean(batch)}
        onClose={onClose}
        title={d?.title ?? t('messages.drawerTitle')}
        description={d ? `${date(d.sentAt, true)}${d.sentBy ? ` · ${typeof d.sentBy === 'string' ? d.sentBy : d.sentBy.name ?? ''}` : ''}` : undefined}
        footer={canSend && unread.length > 0 ? (
          <AdminButton className="w-full" onClick={() => setConfirm(true)}>
            <RotateCw size={15} aria-hidden />
            {t('messages.resendUnread', { count: num(unread.length) })}
          </AdminButton>
        ) : undefined}
      >
        {!d ? <LoadingBlock /> : (
          <div className="flex flex-col gap-5">
            <article className="rounded-2xl border border-primary-text/10 bg-primary-text/[0.03] p-4">
              {d.important && <Pill tone="accent">{t('messages.importantPill')}</Pill>}
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-primary-text/85">{d.body}</p>
              {d.button && <span className="mt-3 inline-flex h-9 items-center rounded-xl bg-accent px-4 text-sm font-medium text-on-emphasis">{d.button.label}</span>}
            </article>
            <div className="flex flex-col items-start gap-2 text-sm text-primary-text/80">
              <span>{t('emails.inAccount', { count: num(d.recipients.length) })}</span>
              <span>{emails.length ? t('emails.summary', { delivered: count('delivered'), pending: count('pending'), failed: count('failed') }) : t('emails.bellOnly')}</span>
              {canSend && failed.length > 0 && batch && (
                <AdminButton variant="secondary" disabled={again.busy !== null} onClick={() => void again.resend('batch', { batch })}>
                  {again.busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RotateCw size={15} aria-hidden />}
                  {t('emails.resendFailed', { count: num(failed.length) })}
                </AdminButton>
              )}
            </div>
            {list(unread, 'wait')}
            {list(read, 'ok')}
          </div>
        )}
      </Drawer>
      <Dialog
        open={confirm}
        onClose={() => !busy && setConfirm(false)}
        title={t('messages.resendTitle')}
        description={t('messages.resendText', { count: num(unread.length) })}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <AdminButton variant="secondary" disabled={busy} onClick={() => setConfirm(false)}>{t('common.cancel')}</AdminButton>
            <AdminButton disabled={busy} onClick={() => void resend()}>
              {busy && <Loader2 size={15} className="animate-spin" aria-hidden />}
              {t('messages.resendGo')}
            </AdminButton>
          </div>
        }
      >
        <AdminSwitch checked={email} onChange={setEmail} label={t('messages.email')} description={t('messages.emailHelp')} />
      </Dialog>
    </>
  )
}
