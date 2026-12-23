// Small shared pieces for the admin phase-5 pages: pills, file preview, stats, owner picker, upload dialog.
import { Download, FileVideo, Loader2, Pencil, Play, Sparkles, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { downloadFile, searchContentPartners, updateContent, uploadContentFile } from '../../../../api/partnerContent.admin'
import { useToast } from '../../../../context/ToastContext'
import { refreshContentBadges } from '../../../../hooks/useAdminNavBadges'
import { cn } from '../../../../lib/cn'
import { addUploads, isVideoFile, onUploadDone } from '../../../../lib/mediaUploads'
import { STAT_KEYS, type ContentCard, type ContentSource, type ContentStatus, type FileRef, type StatKey } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Pill, StatusBadge, type StatusTone } from '../hub/kit'
import { textArea } from '../work/helpers'
import { PartnerPicker } from '../work/pickers'
import { sizeText, isVideo, useAuthBlob, useCT } from './helpers'

/** Owner picker search that works with only the partnerContent permission. */
const findPartners = async (q: string) => ((await searchContentPartners(q)).data ?? []).map((x) => ({ _id: x._id, name: x.name, code: x.code ?? undefined }))

type Tone = 'neutral' | 'accent' | 'warning' | 'danger' | 'success'
const STATUS_TONE: Record<ContentStatus, StatusTone> = {
  owner_unknown: 'warn',
  awaiting_partner: 'warn',
  in_review: 'warn',
  changes: 'warn',
  approved: 'ok',
  rejected: 'danger',
  gone: 'danger',
}

export function StatusPill({ status }: { status: ContentStatus }) {
  const { t } = useCT()
  return <StatusBadge tone={STATUS_TONE[status]}>{t(`content.status.${status}`)}</StatusBadge>
}

const SOURCE_TONE: Record<ContentSource, Tone> = { partner_link: 'neutral', admin: 'neutral', meta_ig_tag: 'accent', meta_fb_mention: 'accent', meta_story: 'accent' }
export function SourcePill({ source }: { source: ContentSource }) {
  const { t } = useCT()
  return <Pill tone={SOURCE_TONE[source]}>{t(`content.source.${source}`)}</Pill>
}

/** Image or video served from the admin file URL (needs the auth header, so it is fetched as a blob). */
export function MediaThumb({ file, className, alt, fit = 'cover' }: { file: FileRef | null; className?: string; alt: string; fit?: 'cover' | 'contain' }) {
  const { t } = useCT()
  const video = isVideo(file?.mime)
  const [play, setPlay] = useState(false)
  const blob = useAuthBlob(file?.url, Boolean(file) && (!video || play))
  const box = cn('relative flex items-center justify-center overflow-hidden rounded-xl border border-primary-text/10 bg-primary-text/[0.05]', className)
  if (!file) return <div className={cn(box, 'text-xs text-primary-text/40')}>{t('content.noPreview')}</div>
  if (video) {
    if (play && blob.src) return <div className={box}><video src={blob.src} controls autoPlay playsInline className="size-full object-contain" aria-label={alt} /></div>
    return (
      <button type="button" onClick={() => setPlay(true)} className={cn(box, 'flex-col gap-1.5 text-primary-text/70 hover:bg-primary-text/[0.09]', focusRingClasses)} aria-label={t('content.playVideo')}>
        {play ? <Loader2 size={22} className="animate-spin" aria-hidden /> : <Play size={26} aria-hidden />}
        <span className="flex items-center gap-1 text-xs"><FileVideo size={13} aria-hidden /> <span dir="ltr">{sizeText(file.size)}</span></span>
      </button>
    )
  }
  return (
    <div className={box}>
      {blob.src ? <img src={blob.src} alt={alt} className={cn('size-full', fit === 'cover' ? 'object-cover' : 'object-contain')} /> : blob.failed ? <span className="text-xs text-support-error">{t('content.previewFailed')}</span> : <Loader2 size={18} className="animate-spin text-primary-text/40" aria-hidden />}
    </div>
  )
}

export function DownloadButton({ file, size = 'sm', label }: { file: FileRef; size?: 'sm' | 'md'; label?: string }) {
  const { t, err } = useCT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <AdminButton
      variant="secondary"
      size={size}
      loading={busy}
      onClick={() => {
        setBusy(true)
        downloadFile(file)
          .catch((e) => toast.error(t('common.failed'), err(e)))
          .finally(() => setBusy(false))
      }}
    >
      <Download size={14} aria-hidden /> {label ?? t('content.download')}
    </AdminButton>
  )
}

// ───────── stats ─────────
const SRC_CLS: Record<string, string> = { meta: 'bg-accent/12 text-accent', ai: 'bg-support-warning/12 text-support-warning', manual: 'bg-primary-text/10 text-primary-text/70' }

export function StatsBox({ card, canEdit, onSaved, hideTitle }: { card: ContentCard; canEdit: boolean; onSaved: () => void; hideTitle?: boolean }) {
  const { t, num, err } = useCT()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const keys = card.format === 'story' ? STAT_KEYS : STAT_KEYS.filter((k) => !['replies', 'linkClicks'].includes(k) || card.stats[k] != null)
  const unclear = new Set(card.ai.unclear)
  const empty = STAT_KEYS.every((k) => card.stats[k] == null) && unclear.size === 0
  const start = () => {
    setDraft(Object.fromEntries(STAT_KEYS.map((k) => [k, card.stats[k] == null ? '' : String(card.stats[k])])))
    setEditing(true)
  }
  async function save() {
    const stats: Partial<Record<StatKey, number | null>> = {}
    for (const k of STAT_KEYS) {
      const raw = (draft[k] ?? '').trim()
      const now = raw === '' ? null : Number(raw)
      if (now !== null && (!Number.isFinite(now) || now < 0)) return toast.error(t('common.failed'), t('content.stats.bad'))
      if (now !== card.stats[k]) stats[k] = now
    }
    if (!Object.keys(stats).length) return setEditing(false)
    setBusy(true)
    try {
      await updateContent(card._id, { stats })
      toast.success(t('content.toast.saved'))
      setEditing(false)
      onSaved()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(false)
    }
  }
  const all = editing ? STAT_KEYS : keys
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('flex items-center gap-2', hideTitle ? 'justify-end' : 'justify-between')}>
        {!hideTitle && <span className="text-xs font-semibold text-primary-text/60">{t('content.stats.title')}</span>}
        {canEdit && !editing && (
          <button type="button" onClick={start} className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-accent hover:bg-accent/10', focusRingClasses)}>
            <Pencil size={12} aria-hidden /> {t('content.stats.edit')}
          </button>
        )}
      </div>
      {!editing && empty && <p className="rounded-xl border border-dashed border-primary-text/15 px-3 py-2 text-xs text-primary-text/55">{t('content.stats.empty')}</p>}
      <dl className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', !editing && empty && 'hidden')}>
        {all.map((k) => {
          const v = card.stats[k]
          const src = card.statsSource[k]
          return (
            <div key={k} className="min-w-0 rounded-xl border border-primary-text/10 bg-primary-text/[0.025] px-2.5 py-1.5">
              <dt className="flex items-center justify-between gap-1 text-xs text-primary-text/55">
                <span className="truncate">{t(`content.stats.${k}`)}</span>
                {v != null && src && <span className={cn('rounded-full px-1.5 text-[10px] font-medium', SRC_CLS[src])}>{t(`content.statSource.${src}`)}</span>}
              </dt>
              <dd className="mt-0.5">
                {editing ? (
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    className={cn(adminInputClass, 'h-8 px-2')}
                    value={draft[k] ?? ''}
                    aria-label={t(`content.stats.${k}`)}
                    onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
                  />
                ) : v != null ? (
                  <span className="text-base font-bold text-primary-text">{num(v)}</span>
                ) : unclear.has(k) ? (
                  <span className="text-xs font-medium text-support-warning">{t('content.stats.unclear')}</span>
                ) : (
                  <span className="text-sm text-primary-text/35">—</span>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      {editing && (
        <div className="flex gap-2">
          <AdminButton size="sm" loading={busy} onClick={() => void save()}>{t('common.save')}</AdminButton>
          <AdminButton size="sm" variant="secondary" onClick={() => setEditing(false)}>{t('common.cancel')}</AdminButton>
        </div>
      )}
      {!editing && card.ai.status === 'done' && (
        <p className="flex items-center gap-1 text-xs text-primary-text/55"><Sparkles size={12} aria-hidden /> {t('content.stats.aiRead')}</p>
      )}
    </div>
  )
}

// ───────── dialogs ─────────
export function NoteDialog({
  open,
  title,
  help,
  required,
  confirm,
  danger,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean
  title: string
  help?: string
  required?: boolean
  confirm: string
  danger?: boolean
  busy?: boolean
  onClose: () => void
  onSubmit: (note: string) => void
}) {
  const { t } = useCT()
  const [note, setNote] = useState('')
  const ok = !required || note.trim().length >= 2
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton variant={danger ? 'danger' : 'primary'} disabled={!ok} loading={busy} onClick={() => onSubmit(note.trim())}>{confirm}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        {help && <p className="text-sm text-primary-text/70">{help}</p>}
        <textarea className={textArea} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} aria-label={title} placeholder={t('content.noteHint')} />
      </div>
    </Dialog>
  )
}

/** «مين ده؟»: pick the partner who owns a content, optionally remember the account. */
export function OwnerDialog({ open, card, busy, onClose, onSubmit }: { open: boolean; card: ContentCard; busy?: boolean; onClose: () => void; onSubmit: (partner: string, remember: boolean) => void }) {
  const { t } = useCT()
  const [picked, setPicked] = useState<{ _id: string; name: string; code?: string }[]>([])
  const [remember, setRemember] = useState(true)
  const sug = card.suggestion
  const who = card.authorHandle ?? ''
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title={t('content.owner.title')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton disabled={picked.length === 0} loading={busy} onClick={() => onSubmit(picked[0]._id, remember)}>{t('content.owner.confirm')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-primary-text/70">{who ? t('content.owner.help', { who }) : t('content.owner.helpNone')}</p>
        {sug && picked.length === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/[0.07] px-3 py-2.5">
            <div className="text-sm">
              <p className="font-semibold text-primary-text">{sug.name}</p>
              <p className="text-xs text-primary-text/60">{t('content.owner.suggested', { code: sug.code ?? '—' })}</p>
            </div>
            <AdminButton size="sm" onClick={() => setPicked([{ _id: sug._id, name: sug.name, code: sug.code ?? undefined }])}>{t('content.owner.yesSuggested', { name: sug.name })}</AdminButton>
          </div>
        )}
        <PartnerPicker single value={picked} onChange={setPicked} search={findPartners} />
        <label className="flex items-start gap-2 text-sm text-primary-text">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--color-accent,theme(colors.accent))]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>
            {t('content.owner.remember')}
            <span className="block text-xs text-primary-text/55">{t('content.owner.rememberHelp')}</span>
          </span>
        </label>
      </div>
    </Dialog>
  )
}

/** Choose the file of a partner's work. A video goes up in the background, in pieces, and goes on after a cut; a picture is sent here. */
export function UploadDialog({ open, contentId, title, onClose, onDone }: { open: boolean; contentId: string | null; title: string; onClose: () => void; onDone: () => void }) {
  const { t, err } = useCT()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pct, setPct] = useState(0)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  useEffect(
    () =>
      onUploadDone((item) => {
        if (!('content' in item.place)) return
        refreshContentBadges()
        onDone()
      }),
    [onDone],
  )
  function pick(f: File | null) {
    setProblem(null)
    setFile(f)
    if (!f) return
    const video = isVideoFile(f)
    const image = f.type.startsWith('image/')
    if (!video && !image) setProblem(t('content.upload.badType'))
    else if (video && f.size > 1024 ** 3) setProblem(t('content.upload.tooBigVideo'))
    else if (image && f.size > 15 * 1024 * 1024) setProblem(t('content.upload.tooBigImage'))
  }
  async function send() {
    if (!file || !contentId) return
    if (isVideoFile(file)) {
      addUploads([file], { content: contentId })
      toast.success(t('content.upload.started'), t('content.upload.startedHelp'))
      setFile(null)
      onClose()
      return
    }
    setBusy(true)
    setPct(0)
    try {
      await uploadContentFile(contentId, file, setPct)
      toast.success(t('content.toast.fileSaved'))
      refreshContentBadges()
      setFile(null)
      onDone()
      onClose()
    } catch (e) {
      setProblem(err(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="md"
      title={title}
      footer={
        <>
          <AdminButton variant="secondary" disabled={busy} onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton disabled={!file || Boolean(problem)} loading={busy} onClick={() => void send()}><Upload size={14} aria-hidden /> {t('content.upload.send')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,video/webm" className="sr-only" aria-label={t('content.upload.choose')} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        <button type="button" onClick={() => input.current?.click()} className={cn('flex flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-primary-text/15 px-4 py-8 text-center hover:border-accent/50 hover:bg-accent/[0.04]', focusRingClasses)}>
          <Upload size={22} className="text-accent" aria-hidden />
          <span className="text-sm font-medium text-primary-text">{file ? file.name : t('content.upload.choose')}</span>
          <span className="text-xs text-primary-text/55" dir={file ? 'ltr' : undefined}>{file ? sizeText(file.size) : t('content.upload.limits')}</span>
        </button>
        {busy && (
          <div role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-primary-text/10">
            <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.round(pct * 100)}%` }} />
          </div>
        )}
        {busy && <p className="text-xs text-primary-text/60" dir="ltr">{Math.round(pct * 100)}%</p>}
        {problem && <p className="text-sm text-support-error" role="alert">{problem}</p>}
      </div>
    </Dialog>
  )
}

/** The little row of «ستوري» countdown etc. */
export function Countdown({ hours, children }: { hours: number | null; children?: ReactNode }) {
  const { t } = useCT()
  if (hours === null) return null
  return <Pill tone={hours <= 3 ? 'danger' : 'warning'}>{hours === 0 ? t('content.vanished') : t('content.hoursLeft', { n: hours })}{children}</Pill>
}

