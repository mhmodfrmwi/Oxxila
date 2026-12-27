// src/pages/admin/AdminPartnerMessagesPage.tsx — a message from the team to one partner or a group, and what was sent before.
import { Loader2, Pin, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { getLevels, getPartnerDirectory, listMessages, previewMessage, sendMessage } from '../../api/partnerAdmin'
import { listGroups } from '../../api/partnerAutomation'
import { AdminPageHeader, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { AddressesToFix, EmailReport } from '../../components/admin/partners/messages/EmailParts'
import { AvatarStack, MessageDrawer, MessagePreviewCard, RecipientsDialog } from '../../components/admin/partners/messages/MessageParts'
import { errMsg, selectLikeClass, tierLabel, useApi, useDateFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { GroupChoice } from '../../components/admin/partners/groups/FromGroup'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import {
  ADMIN_PARTNER_GROUPS_PATH, PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_DELIVERIES_PATH,
  PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH,
} from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { MessageAudience, MessagePreview } from '../../types/partnerAdmin'

type Kind = 'all' | 'tiers' | 'segment' | 'group' | 'ids'
type Segment = 'selling' | 'sleeping'
type Pick = { _id: string; name: string; code: string }

/** The pages a button in the message can open: [key for the label, partner route]. */
const BUTTON_PAGES: [string, string][] = [
  ['home', PARTNERS_APP_PATH],
  ['campaigns', PARTNERS_CAMPAIGNS_PATH],
  ['challenges', PARTNERS_CHALLENGES_PATH],
  ['ideas', `${PARTNERS_CAMPAIGNS_PATH}?tab=open`],
  ['deliveries', PARTNERS_DELIVERIES_PATH],
  ['money', PARTNERS_MONEY_PATH],
  ['levels', PARTNERS_LEVELS_PATH],
  ['account', PARTNERS_ACCOUNT_PATH],
]

/** Ready-made messages: [key, page of the button]. Their words live in messages.tpl.<key>. */
const TEMPLATES: [string, string][] = [
  ['levelUp', PARTNERS_LEVELS_PATH],
  ['campaign', PARTNERS_CAMPAIGNS_PATH],
  ['deadline', PARTNERS_DELIVERIES_PATH],
  ['paid', PARTNERS_MONEY_PATH],
]

export function AdminPartnerMessagesPage() {
  const { t, i18n } = usePT()
  const toast = useToast()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const canSend = can('partners', 'create')
  const [params] = useSearchParams()
  const { state } = useLocation()
  const [kind, setKind] = useState<Kind>('all')
  const [tiers, setTiers] = useState<string[]>([])
  const [picked, setPicked] = useState<Pick[]>([])
  const [find, setFind] = useState('')
  const [found, setFound] = useState<Pick[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [segment, setSegment] = useState<Segment>('selling')
  const [group, setGroup] = useState('')
  const [page, setPage] = useState('')
  const [btnLabel, setBtnLabel] = useState('')
  const [important, setImportant] = useState(false)
  const [email, setEmail] = useState(true)
  const [sends, setSends] = useState(0)
  const [count, setCount] = useState<MessagePreview | null>(null)
  const [showWho, setShowWho] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const [busy, setBusy] = useState(false)
  const levels = useApi(() => getLevels(), [])
  const groups = useApi((signal) => listGroups(signal), [])
  const history = useApi(() => listMessages(), [])

  // arrive with partners picked (?to=id&name=..., or a list from another page)
  useEffect(() => {
    const from = state as { to?: Pick[]; group?: string } | null
    if (from?.group) {
      setKind('group')
      setGroup(from.group)
      return
    }
    if (from?.to?.length) {
      setKind('ids')
      setPicked(from.to)
      return
    }
    const to = params.get('to')
    if (to) {
      setKind('ids')
      setPicked([{ _id: to, name: params.get('name') ?? to, code: '' }])
    }
  }, [params, state])

  const audience: MessageAudience | null =
    kind === 'all' ? { type: 'all' } : kind === 'segment' ? { type: 'segment', segment } : kind === 'group' ? (group ? { type: 'group', group } : null) : kind === 'tiers' ? (tiers.length ? { type: 'tiers', tiers } : null) : picked.length ? { type: 'ids', ids: picked.map((p) => p._id) } : null

  useEffect(() => {
    if (!audience) {
      setCount(null)
      return
    }
    let live = true
    previewMessage(audience)
      .then((r) => live && setCount(r.data ?? null))
      .catch(() => live && setCount(null))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, segment, group, tiers.join(','), picked.map((p) => p._id).join(',')])

  useEffect(() => {
    if (!find.trim()) {
      setFound([])
      return
    }
    const id = window.setTimeout(() => {
      getPartnerDirectory({ status: 'all', q: find, sort: 'name', page: 1, limit: 6 })
        .then((r) => setFound((r.data?.rows ?? []).map((x) => ({ _id: x._id, name: x.name, code: x.code }))))
        .catch(() => setFound([]))
    }, 300)
    return () => window.clearTimeout(id)
  }, [find])

  const button = page ? { to: page, label: (btnLabel.trim() || t('messages.defaultButton')).slice(0, 30) } : null
  const ready = canSend && audience && (count?.count ?? 0) > 0 && title.trim().length >= 2 && body.trim().length >= 2

  function applyTemplate(key: string, to: string) {
    setTitle(t(`messages.tpl.${key}.title`))
    setBody(t(`messages.tpl.${key}.body`))
    setPage(to)
    setBtnLabel(t(`messages.tpl.${key}.button`))
  }

  /** Puts {الاسم} or {الكود} where the cursor is in the message. */
  function insert(token: string) {
    const el = bodyRef.current
    const at = el?.selectionStart ?? body.length
    const end = el?.selectionEnd ?? at
    setBody(body.slice(0, at) + token + body.slice(end))
    window.requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(at + token.length, at + token.length)
    })
  }

  const first = count?.recipients?.[0] ?? count?.sample[0]
  const sampleName = first?.name ?? t('messages.sampleName')
  const sampleCode = (first && 'code' in first ? first.code : picked[0]?.code) || t('messages.sampleCode')
  const people = count?.recipients ?? []

  async function send() {
    if (!audience) return
    setBusy(true)
    try {
      const r = await sendMessage({ audience, title: title.trim(), body: body.trim(), ...(button ? { button } : {}), important, email })
      const { recipients = 0, emailed = 0, noAddress = 0, minutes = 0 } = r.data ?? {}
      toast.success(t('messages.sent', { count: recipients }), email ? [t('emails.queued', { count: recipients, emailed, minutes: Math.max(1, minutes) }), noAddress ? t('emails.queuedMissing', { count: noAddress }) : ''].filter(Boolean).join(' ') : t('emails.bellOnly'))
      setTitle('')
      setBody('')
      setPage('')
      setBtnLabel('')
      setImportant(false)
      setEmail(true)
      setSends((n) => n + 1)
      history.reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('messages.title')} subtitle={t('messages.subtitle')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <SectionCard title={t('messages.new')}>
          {!canSend ? (
            <p className="rounded-xl bg-primary-text/[0.04] px-4 py-3 text-sm text-primary-text/60">{t('messages.noCreate')}</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-primary-text">{t('messages.templates')}</span>
                <div className="flex flex-wrap gap-2">
                  {TEMPLATES.map(([key, to]) => (
                    <button key={key} type="button" onClick={() => applyTemplate(key, to)} className="rounded-full border border-primary-text/15 px-3 py-1 text-sm text-primary-text/75 transition-colors hover:border-accent/40 hover:text-accent">
                      {t(`messages.tpl.${key}.chip`)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-primary-text">{t('messages.to')}</span>
                <div className="max-w-full overflow-x-auto">
                  <Segmented<Kind> value={kind} onChange={setKind} label={t('messages.to')} options={[{ value: 'all', label: t('messages.all') }, { value: 'tiers', label: t('messages.byLevel') }, { value: 'segment', label: t('messages.bySegment') }, { value: 'group', label: t('messages.byGroup') }, { value: 'ids', label: t('messages.selected') }]} />
                </div>
                {kind === 'segment' && (
                  <Segmented<Segment> value={segment} onChange={setSegment} label={t('messages.bySegment')} options={[{ value: 'selling', label: t('messages.selling') }, { value: 'sleeping', label: t('messages.sleeping') }]} />
                )}
                {kind === 'group' && (groups.data?.length ? (
                  <GroupChoice groups={groups.data} value={group} label={t('messages.byGroup')} onChange={setGroup} />
                ) : (
                  <p className="text-sm text-primary-text/70">{t('messages.noGroups')} <Link to={ADMIN_PARTNER_GROUPS_PATH} className="font-medium text-accent hover:underline">{t('messages.makeGroup')}</Link></p>
                ))}
                {kind === 'tiers' && (
                  <div className="flex flex-wrap gap-2">
                    {(levels.data?.tiers ?? []).map((x) => {
                      const on = tiers.includes(x.key)
                      return (
                        <button key={x.key} type="button" aria-pressed={on} onClick={() => setTiers(on ? tiers.filter((k) => k !== x.key) : [...tiers, x.key])} className={cn('rounded-full border px-3 py-1 text-sm transition-colors', on ? 'border-accent bg-accent/15 text-accent' : 'border-primary-text/15 text-primary-text/70 hover:border-accent/40')}>
                          {tierLabel(x, i18n.language)} · {num(x.partners)}
                        </button>
                      )
                    })}
                  </div>
                )}
                {kind === 'ids' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      {picked.map((p) => (
                        <button key={p._id} type="button" onClick={() => setPicked(picked.filter((x) => x._id !== p._id))} className="inline-flex items-center gap-1.5 rounded-full border border-primary-text/10 bg-primary-text/[0.05] px-3 py-1 text-sm hover:border-support-error/40" title={t('common.remove')}>
                          {p.name} <span aria-hidden className="text-primary-text/40">×</span>
                        </button>
                      ))}
                    </div>
                    <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('messages.find')} aria-label={t('messages.find')} className={adminInputClass} />
                    {found.filter((f) => !picked.some((p) => p._id === f._id)).map((f) => (
                      <button key={f._id} type="button" className="flex items-center justify-between rounded-xl border border-primary-text/10 px-3 py-2 text-start text-sm hover:border-accent/40 hover:bg-accent/5" onClick={() => { setPicked([...picked, f]); setFind('') }}>
                        <span>{f.name}</span>
                        <span dir="ltr" className="text-xs text-primary-text/50">{f.code}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3" aria-live="polite">
                  {count && <AvatarStack people={count.sample} total={count.count} />}
                  <span className={cn('text-sm', count?.count ? 'text-primary-text/80' : 'text-primary-text/45')}>
                    {audience ? (count ? t('messages.willReach', { count: num(count.count) }) : '…') : t('messages.pickWho')}
                  </span>
                  {count && count.count > 0 && (
                    <button type="button" onClick={() => setShowWho(true)} className="text-sm font-medium text-accent hover:underline">{t('messages.seeWho')}</button>
                  )}
                </div>
              </div>
              <AdminField label={t('messages.titleField')}>
                {({ id }) => <input id={id} className={adminInputClass} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}
              </AdminField>
              <AdminField label={t('messages.body')} help={t('messages.bodyHelp')}>
                {({ id }) => (
                  <>
                    <textarea id={id} ref={bodyRef} rows={5} maxLength={2000} className={cn(adminInputClass, 'h-auto resize-y py-2.5 leading-6')} value={body} onChange={(e) => setBody(e.target.value)} />
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-primary-text/55">
                      <span>{t('messages.placeholders')}</span>
                      {['{الاسم}', '{الكود}'].map((tok) => (
                        <button key={tok} type="button" onClick={() => insert(tok)} className="rounded-full border border-primary-text/15 px-2.5 py-0.5 text-primary-text/75 hover:border-accent/40 hover:text-accent">{tok}</button>
                      ))}
                    </div>
                  </>
                )}
              </AdminField>
              <div className="grid gap-3 sm:grid-cols-2">
                <AdminField label={t('messages.buttonPage')} help={t('messages.buttonHelp')}>
                  {({ id }) => (
                    <select id={id} className={cn(selectLikeClass, 'w-full')} value={page} onChange={(e) => setPage(e.target.value)}>
                      <option value="">{t('messages.noButton')}</option>
                      {BUTTON_PAGES.map(([key, to]) => <option key={key} value={to}>{t(`messages.pages.${key}`)}</option>)}
                    </select>
                  )}
                </AdminField>
                <AdminField label={t('messages.buttonLabel')}>
                  {({ id }) => <input id={id} className={adminInputClass} maxLength={30} disabled={!page} placeholder={t('messages.defaultButton')} value={btnLabel} onChange={(e) => setBtnLabel(e.target.value)} />}
                </AdminField>
              </div>
              <AdminSwitch checked={important} onChange={setImportant} label={t('messages.important')} description={t('messages.importantHelp')} />
              <AdminSwitch checked={email} onChange={setEmail} label={t('messages.email')} description={t('messages.emailHelp')} />
              <AdminButton className="self-start" disabled={!ready || busy} onClick={() => void send()}>
                {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Send size={15} className="rtl:-scale-x-100" aria-hidden />}
                {count?.count ? t('messages.sendTo', { count: num(count.count) }) : t('messages.send')}
              </AdminButton>
            </div>
          )}
        </SectionCard>

        <div className="flex min-w-0 flex-col gap-5">
          {canSend && (
            <SectionCard title={t('messages.preview')}>
              <MessagePreviewCard title={title} body={body} button={button} important={important} name={sampleName} code={sampleCode} />
            </SectionCard>
          )}
          <SectionCard title={t('messages.history')}>
            {!history.data || history.data.length === 0 ? (
              <EmptyState bare title={t('messages.empty')} description={t('messages.emptyHelp')} />
            ) : (
              <ul className="flex flex-col divide-y divide-primary-text/10">
                {history.data.map((m) => {
                  const pct = m.recipients ? Math.round((m.read / m.recipients) * 100) : 0
                  return (
                    <li key={m.batch}>
                      <button type="button" onClick={() => setOpen(m.batch)} className="flex w-full flex-col gap-1.5 rounded-xl py-3 text-start transition-colors hover:bg-primary-text/[0.03]">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <b className="flex min-w-0 items-center gap-1.5 text-sm text-primary-text">
                            {m.important && <Pin size={13} aria-label={t('messages.importantPill')} className="shrink-0 text-accent" />}
                            <span className="truncate">{m.title}</span>
                          </b>
                          <span className="text-xs text-primary-text/50">{date(m.sentAt, true)}</span>
                        </span>
                        <span className="flex items-center gap-2" aria-label={t('messages.readOf', { read: num(m.read), total: num(m.recipients) })}>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-text/10"><span className="block h-full rounded-full bg-support-success" style={{ width: `${pct}%` }} /></span>
                          <span className="text-xs text-primary-text/60">{t('messages.readOf', { read: num(m.read), total: num(m.recipients) })}</span>
                        </span>
                        <span className="text-xs text-primary-text/70">{m.emails ? t('emails.summary', { delivered: num(m.emails.delivered), pending: num(m.emails.pending), failed: num(m.emails.failed) }) : t('emails.bellOnly')}</span>
                        {m.sentBy && <span className="text-xs text-primary-text/45">{typeof m.sentBy === 'string' ? m.sentBy : m.sentBy.name}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
      <EmailReport canSend={canSend} version={sends} />
      <AddressesToFix canEdit={can('partners', 'update')} />
      <RecipientsDialog open={showWho} onClose={() => setShowWho(false)} people={people.length ? people : (count?.sample ?? []).map((s) => ({ ...s, code: '' }))} />
      <MessageDrawer batch={open} onClose={() => setOpen(null)} onChanged={() => { history.reload(); setSends((n) => n + 1) }} canSend={canSend} />
    </div>
  )
}
