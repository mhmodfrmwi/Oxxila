// src/pages/admin/AdminPartnerMessagesPage.tsx — a message from the team to one partner or a group, and what was sent before.
import { Loader2, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getLevels, getPartnerDirectory, listMessages, previewMessage, sendMessage } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { Pill, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { errMsg, tierLabel, useApi, useDateFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { MessageAudience } from '../../types/partnerAdmin'

type Kind = 'all' | 'tiers' | 'ids'
type Pick = { _id: string; name: string; code: string }

export function AdminPartnerMessagesPage() {
  const { t, i18n } = usePT()
  const toast = useToast()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const canSend = can('partners', 'create')
  const [params] = useSearchParams()
  const [kind, setKind] = useState<Kind>('all')
  const [tiers, setTiers] = useState<string[]>([])
  const [picked, setPicked] = useState<Pick[]>([])
  const [find, setFind] = useState('')
  const [found, setFound] = useState<Pick[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [link, setLink] = useState('')
  const [email, setEmail] = useState(false)
  const [count, setCount] = useState<{ count: number; sample: { _id: string; name: string }[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const levels = useApi(() => getLevels(), [])
  const history = useApi(() => listMessages(), [])

  // arrive with a partner picked (?to=id&name=...)
  useEffect(() => {
    const to = params.get('to')
    if (to) {
      setKind('ids')
      setPicked([{ _id: to, name: params.get('name') ?? to, code: '' }])
    }
  }, [params])

  const audience: MessageAudience | null =
    kind === 'all' ? { type: 'all' } : kind === 'tiers' ? (tiers.length ? { type: 'tiers', tiers } : null) : picked.length ? { type: 'ids', ids: picked.map((p) => p._id) } : null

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
  }, [kind, tiers.join(','), picked.map((p) => p._id).join(',')])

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

  const linkBad = link.trim() !== '' && (!link.startsWith('/') || link.startsWith('//'))
  const ready = canSend && audience && (count?.count ?? 0) > 0 && title.trim().length >= 2 && body.trim().length >= 2 && !linkBad

  async function send() {
    if (!audience) return
    setBusy(true)
    try {
      const r = await sendMessage({ audience, title: title.trim(), body: body.trim(), ...(link.trim() ? { link: link.trim() } : {}), email })
      toast.success(t('messages.sent', { count: r.data?.recipients ?? 0 }))
      setTitle('')
      setBody('')
      setLink('')
      setEmail(false)
      history.reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title={t('messages.title')} subtitle={t('messages.subtitle')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <SectionCard title={t('messages.new')}>
          {!canSend ? (
            <p className="rounded-xl bg-primary-text/[0.04] px-4 py-3 text-sm text-primary-text/60">{t('messages.noCreate')}</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-primary-text">{t('messages.to')}</span>
                <Segmented<Kind> value={kind} onChange={setKind} label={t('messages.to')} options={[{ value: 'all', label: t('messages.all') }, { value: 'tiers', label: t('messages.byLevel') }, { value: 'ids', label: t('messages.selected') }]} />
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
                <p className={cn('text-sm', count?.count ? 'text-primary-text/80' : 'text-primary-text/45')} aria-live="polite">
                  {audience ? (count ? t('messages.willReach', { count: num(count.count) }) : '…') : t('messages.pickWho')}
                  {count && count.sample.length > 0 && <span className="text-xs text-primary-text/50"> — {count.sample.map((s) => s.name).join('، ')}{count.count > count.sample.length ? '…' : ''}</span>}
                </p>
              </div>
              <AdminField label={t('messages.titleField')}>
                {({ id }) => <input id={id} className={adminInputClass} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}
              </AdminField>
              <AdminField label={t('messages.body')} help={t('messages.bodyHelp')}>
                {({ id }) => <textarea id={id} rows={5} maxLength={2000} className={cn(adminInputClass, 'h-auto resize-y py-2.5 leading-6')} value={body} onChange={(e) => setBody(e.target.value)} />}
              </AdminField>
              <AdminField label={t('messages.link')} help={t('messages.linkHelp')} error={linkBad ? t('messages.linkBad') : null}>
                {({ id }) => <input id={id} dir="ltr" placeholder="/partners/app/money" className={adminInputClass} value={link} onChange={(e) => setLink(e.target.value)} />}
              </AdminField>
              <AdminSwitch checked={email} onChange={setEmail} label={t('messages.email')} description={t('messages.emailHelp')} />
              <AdminButton className="self-start" disabled={!ready || busy} onClick={() => void send()}>
                {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Send size={15} className="rtl:-scale-x-100" aria-hidden />}
                {count?.count ? t('messages.sendTo', { count: num(count.count) }) : t('messages.send')}
              </AdminButton>
            </div>
          )}
        </SectionCard>

        <SectionCard title={t('messages.history')}>
          {!history.data || history.data.length === 0 ? (
            <EmptyState title={t('messages.empty')} />
          ) : (
            <ul className="flex flex-col divide-y divide-primary-text/10">
              {history.data.map((m) => (
                <li key={m.batch} className="flex flex-col gap-1 py-3">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <b className="text-sm text-primary-text">{m.title}</b>
                    <span className="text-xs text-primary-text/50">{date(m.sentAt, true)}</span>
                  </span>
                  <p className="line-clamp-2 whitespace-pre-line text-xs leading-5 text-primary-text/65">{m.body}</p>
                  <span className="flex flex-wrap items-center gap-2 text-xs">
                    <Pill>{t('messages.recipients', { count: m.recipients })}</Pill>
                    <Pill tone="success">{t('messages.read', { count: m.read })}</Pill>
                    {m.sentBy && <span className="text-primary-text/45">{typeof m.sentBy === 'string' ? m.sentBy : m.sentBy.name}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
