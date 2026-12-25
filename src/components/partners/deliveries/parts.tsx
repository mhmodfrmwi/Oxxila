// Pieces of the deliveries pages: state tags, steps, task cards, the file picker, «هو ده؟», send again.
import { AtSign, CalendarClock, Check, CircleHelp, ExternalLink, Image as ImageIcon, ImagePlus, Link2, ListChecks, Megaphone, Package, Play, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { confirmMyContent, getMyDeliveries, resubmitMyContent } from '../../../api/partnerDeliveries'
import { PARTNERS_ADD_CONTENT_PATH, partnerTaskPath } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import type { ContentStatus, DeliveryState, MyContent, TaskCard, TaskStep } from '../../../types/partnerDeliveries'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../account/parts'
import '../../../styles/partners-work.css'
import { Thumb } from '../workParts'
import { Field, Meter, PButton, PDialog, PLink, SoftIcon, Tag } from '../ui'
import { num } from '../../../utils/partnerDash'
import { ShotsPick } from './ShotsPick'
import { SendVideoButton } from './SendVideo'
import { cairoDay, checkFile, contentLabel, contentTone, deliveryError, fileSize, isImageFile, shotTooSmall, stateTone, tasksFor, urlHost, type PickKind } from './helpers'

export const StateTag = ({ state }: { state: DeliveryState }) => {
  const { t } = useTranslation('hub')
  return <Tag tone={stateTone(state)}>{t(`deliv.state.${state}`)}</Tag>
}

export const ContentTag = ({ status }: { status: ContentStatus }) => {
  const { t } = useTranslation('hub')
  return <Tag tone={contentTone(status)}>{t(`deliv.cstatus.${status}`)}</Tag>
}

// ── Steps ──

const STEP_HINT: Record<TaskStep['key'], string> = { received: 'deliv.step.receivedHint', posted: 'deliv.step.postedHint', delivered: 'deliv.step.deliveredHint', review: 'deliv.step.reviewHint' }

/** المنتج وصلك · نزّل المحتوى · أكّد التسليم · المراجعة */
export function Steps({ steps, deliverBy }: { steps: TaskStep[]; deliverBy: string | null }) {
  const { t, i18n } = useTranslation('hub')
  const finished = (s: TaskStep) => s.done || (s.key === 'review' && s.state === 'approved')
  const current = steps.find((s) => !finished(s))?.key ?? null
  return (
    <ol className="pp-tl" aria-label={t('deliv.step.aria')}>
      {steps.map((s, i) => {
        const approved = s.key === 'review' && s.state === 'approved'
        const changes = s.key === 'review' && s.state === 'changes'
        const label = s.done || approved
          ? t(`deliv.step.${s.key}Done`)
          : changes ? t('deliv.step.reviewChanges') : t(`deliv.step.${s.key}`)
        const sub = s.at && (s.done || approved) ? cairoDay(s.at, i18n.language)
          : s.key === 'posted' && deliverBy ? t('deliv.step.until', { date: cairoDay(deliverBy, i18n.language) })
            : t(STEP_HINT[s.key])
        return (
          <li key={s.key} className={cn((s.done || approved) && 'done', s.key === current && 'now')}>
            <span className="pp-tl-n">{s.done || approved ? <Check size={15} strokeWidth={2.6} aria-hidden /> : i + 1}</span>
            <b className="block text-[13px] font-semibold">{label}</b>
            <span className="pp-m block text-xs">{sub}</span>
          </li>
        )
      })}
    </ol>
  )
}

// ── Cards and rows ──

/** The glyph of where the content was posted, on a neutral tile. */
const PLATFORM: Record<MyContent['platform'], [string, ReactNode]> = {
  instagram: ['bg-[var(--pp-tint)] text-[var(--pp-body)]', <InstagramIcon size={18} />],
  tiktok: ['bg-[var(--pp-tint)] text-[var(--pp-body)]', <TikTokIcon size={17} />],
  facebook: ['bg-[var(--pp-tint)] text-[var(--pp-body)]', <FacebookIcon size={18} />],
  other: ['bg-[var(--pp-tint)] text-[var(--pp-body)]', <Link2 size={18} aria-hidden />],
}

export function PlatformIcon({ platform, className }: { platform: MyContent['platform']; className?: string }) {
  const [look, glyph] = PLATFORM[platform] ?? PLATFORM.other
  return <span className={cn('flex size-10 flex-none items-center justify-center rounded-[var(--pp-r1,10px)]', look, className)}>{glyph}</span>
}

/** The four steps of a task as a thin bar: what is behind you, what you are on, what is left. */
function TaskBar({ steps }: { steps: TaskStep[] }) {
  const { t } = useTranslation('hub')
  const finished = (s: TaskStep) => s.done || (s.key === 'review' && s.state === 'approved')
  const at = steps.findIndex((s) => !finished(s))
  const now = at === -1 ? null : steps[at]
  const label = (s: TaskStep) => (finished(s) ? t(`deliv.step.${s.key}Done`) : s.key === 'review' && s.state === 'changes' ? t('deliv.step.reviewChanges') : t(`deliv.step.${s.key}`))
  return (
    <div className="pw-track">
      <div className="pw-track-t">
        {now ? <><span className="pp-m">{t('deliv.stepOf', { n: at + 1, total: steps.length })}</span><b>{label(now)}</b></> : <b>{t('deliv.allDone')}</b>}
      </div>
      <ol aria-label={t('deliv.step.aria')}>
        {steps.map((s, i) => (
          <li key={s.key} className={cn(finished(s) && 'done', i === at && 'now')} aria-current={i === at ? 'step' : undefined} title={label(s)}>
            <span className="sr-only">{label(s)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** The big number of days left (or the state, when there is no clock). */
export function DaysLeft({ d }: { d: TaskCard['delivery'] }) {
  const { t } = useTranslation('hub')
  const open = d.state === 'due' || d.state === 'late' || d.state === 'changes'
  if (!open || d.daysLeft === null) return <span className="pw-cd none"><StateTag state={d.state} /></span>
  const late = d.state === 'late' || d.daysLeft < 0
  const tone = late ? 'no' : d.daysLeft <= 7 ? 'wa' : 'far'
  return (
    <span className={cn('pw-cd', tone)}>
      <b>{late ? '!' : num(d.daysLeft)}</b>
      <span>{late ? t('deliv.lateTag') : d.daysLeft === 0 ? t('pWork.lastDay') : t('deliv.daysUnit', { count: d.daysLeft })}</span>
    </span>
  )
}

export function TaskCardView({ card }: { card: TaskCard }) {
  const { t, i18n } = useTranslation('hub')
  const d = card.delivery
  const open = d.state === 'due' || d.state === 'late' || d.state === 'changes'
  const cta = d.state === 'due' || d.state === 'late' ? 'deliv.cta.deliverNow' : d.state === 'changes' ? 'deliv.cta.fix' : 'deliv.cta.details'
  const story = card.required.anyOf.length === 1 && card.required.anyOf[0] === 'story'
  const detailsTo = partnerTaskPath(card.kind, card.item)
  const to = d.state === 'due' || d.state === 'late' ? `${PARTNERS_ADD_CONTENT_PATH}?type=${story ? 'story' : 'post'}&kind=${card.kind}&item=${card.item}` : detailsTo
  return (
    <article className="pw-task">
      <span className="pw-prod">
        {card.product?.image ? <img src={card.product.image} alt="" loading="lazy" /> : <Package size={34} strokeWidth={1.5} aria-hidden />}
      </span>
      <div className="pw-task-b">
        <div className="pw-task-tag">
          <Tag>{t(card.kind === 'batch' ? 'pWork.fromBatch' : 'pWork.fromCampaign')}</Tag>
          <span className="pp-m">{card.title}</span>
          {card.waiting ? <Tag tone="wa"><CircleHelp size={13} aria-hidden />{t('deliv.confirm.chip')}</Tag> : null}
        </div>
        <h3>{card.required.text}</h3>
        {card.product ? <span className="pp-m pw-task-p">{card.product.name}</span> : null}
        <div className="pw-brief">
          {card.tag ? <span><AtSign size={14} strokeWidth={1.9} aria-hidden /><bdi dir="ltr">{card.tag.replace(/^@/, '')}</bdi></span> : null}
          {card.adLabel ? <span><Megaphone size={14} strokeWidth={1.9} aria-hidden />{t('deliv.adWord')}</span> : null}
          {d.deliverBy && open ? <span><CalendarClock size={14} strokeWidth={1.9} aria-hidden />{t('deliv.step.until', { date: cairoDay(d.deliverBy, i18n.language) })}</span> : null}
        </div>
        <TaskBar steps={card.steps} />
      </div>
      <div className="pw-task-a">
        <DaysLeft d={d} />
        <div className="pw-task-btns">
          <PLink to={to} kind={open ? 'p' : 'l'}>{t(cta)}</PLink>
          {to !== detailsTo ? <PLink to={detailsTo} kind="l" icon={ListChecks}>{t('deliv.exactly')}</PLink> : null}
        </div>
      </div>
    </article>
  )
}

type Bucket = 'review' | 'approved' | 'changes'
const bucketOf = (status: ContentStatus): Bucket | null =>
  status === 'approved' ? 'approved' : status === 'changes' ? 'changes' : status === 'in_review' || status === 'owner_unknown' || status === 'awaiting_partner' ? 'review' : null

const BUCKETS: Bucket[] = ['review', 'approved', 'changes']

const GLYPH: Record<MyContent['platform'], ReactNode> = {
  instagram: <InstagramIcon size={14} />,
  tiktok: <TikTokIcon size={14} />,
  facebook: <FacebookIcon size={14} />,
  other: <Link2 size={14} aria-hidden />,
}

function PostCard({ c, onChanged }: { c: MyContent; onChanged: () => void }) {
  const picture = c.postShot ?? c.shots[0]
  const { t, i18n } = useTranslation('hub')
  const free = c.task.kind === 'none'
  const video = c.format === 'reel' || (c.platform === 'tiktok' && c.format !== 'story')
  const title = `${contentLabel(t, c.format)} · ${free || !c.task.label ? t('deliv.ownLabel') : c.task.label}`
  const body = (
    <>
      <span className={cn('pw-img', c.platform, !picture && 'none')}>
        {picture ? <img src={picture.url} alt="" loading="lazy" /> : null}
        <span className="pw-pf">{GLYPH[c.platform] ?? GLYPH.other}</span>
        {video ? <span className="pw-play"><Play size={18} fill="currentColor" aria-hidden /></span> : picture ? null : <span className="pw-play"><ImageIcon size={18} aria-hidden /></span>}
      </span>
      <span className="pw-meta">
        <b>{title}</b>
        <span className="pw-meta-r"><span>{cairoDay(c.postedAt ?? c.createdAt, i18n.language)}</span><ContentTag status={c.status} /></span>
      </span>
    </>
  )
  const card = c.url
    ? <a href={c.url} target="_blank" rel="noopener noreferrer" className="pw-post">{body}</a>
    : <div className="pw-post">{body}</div>
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <div className="w-full">{card}</div>
      {c.file.send ? <SendVideoButton content={c} onDone={onChanged} /> : c.file.original ? <span className="pp-m pp-s inline-flex items-center gap-1.5"><Check size={14} strokeWidth={2.4} aria-hidden className="pp-okc" />{t('deliv.video.have')}</span> : null}
    </div>
  )
}

/** Everything the partner delivered, as a gallery with a filter by where it stands. */
export function DeliveredGallery({ items, onChanged }: { items: MyContent[]; onChanged: () => void }) {
  const { t } = useTranslation('hub')
  const [filter, setFilter] = useState<'all' | Bucket>('all')
  const counts = BUCKETS.map((b) => [b, items.filter((c) => bucketOf(c.status) === b).length] as const).filter(([, n]) => n > 0)
  const active = filter === 'all' || counts.some(([b]) => b === filter) ? filter : 'all'
  const shown = active === 'all' ? items : items.filter((c) => bucketOf(c.status) === active)
  const label = (b: 'all' | Bucket) => t(`deliv.filter.${b}`)
  return (
    <section data-pt="deliveries-done" className="pw-card" aria-label={t('deliv.deliveredTitle')}>
      <div className="pw-card-h">
        <h2>{t('deliv.deliveredTitle')}</h2>
        {items.length > 0 && counts.length > 0 ? (
          <div className="pp-seg2 max-w-full overflow-x-auto" role="group" aria-label={t('deliv.filter.aria')}>
            <button type="button" aria-pressed={active === 'all'} onClick={() => setFilter('all')}>{label('all')} <bdi>{items.length}</bdi></button>
            {counts.map(([b, n]) => <button key={b} type="button" aria-pressed={active === b} onClick={() => setFilter(b)}>{label(b)} <bdi>{n}</bdi></button>)}
          </div>
        ) : null}
      </div>
      {items.length ? (
        <div className="pw-gal">{shown.map((c) => <PostCard key={c._id} c={c} onChanged={onChanged} />)}</div>
      ) : (
        <p className="pp-m px-5 pb-5">{t('deliv.deliveredEmpty')}</p>
      )}
    </section>
  )
}

/** One delivered content: where and what, which task it was for, when, and where it stands. */
export function ContentRow({ c, action }: { c: MyContent; action?: ReactNode }) {
  const { t, i18n } = useTranslation('hub')
  const free = c.task.kind === 'none'
  return (
    <li className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 py-3 lg:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1.2fr)_110px_auto]">
      <PlatformIcon platform={c.platform} />
      <span className="min-w-0">
        <b className="block truncate font-semibold">{contentLabel(t, c.format)} · {t(`deliv.platform.${c.platform}`)}</b>
        {c.url ? (
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="pp-m inline-flex max-w-full items-center gap-1 text-[12.5px]"><ExternalLink size={12} aria-hidden className="flex-none" /><bdi dir="ltr" className="truncate">{urlHost(c.url)}</bdi></a>
        ) : <span className="pp-m text-[12.5px]">{t('deliv.fileSent')}</span>}
      </span>
      <span className="col-start-2 row-start-2 flex min-w-0 items-center gap-1.5 text-[13px] lg:col-start-auto lg:row-start-auto">
        <span className={cn('pp-tag flex-none !px-2 !py-0.5 !text-[12px]', free && 'gr')}>{free ? t('deliv.freeTag') : t(c.task.kind === 'batch' ? 'pWork.fromBatch' : 'pWork.fromCampaign')}</span>
        {free ? null : <span className="truncate font-semibold">{c.task.label}</span>}
      </span>
      <span className="pp-m max-lg:hidden text-[13px]">{cairoDay(c.postedAt ?? c.createdAt, i18n.language)}</span>
      <span className="col-start-3 row-span-2 row-start-1 flex flex-col items-end gap-1.5 lg:col-start-auto lg:row-span-1 lg:row-start-auto lg:flex-row lg:items-center">{c.late ? <Tag tone="gr">{t('deliv.lateTag')}</Tag> : null}<ContentTag status={c.status} />{action}</span>
    </li>
  )
}

// ── Files ──

export function FilePick({ label, hint, kind, accept, file, onPick, error, optional, big, sharp }: {
  label: string
  hint?: string
  kind: PickKind
  accept: string
  file: File | null
  onPick: (file: File | null) => void
  error?: string
  optional?: boolean
  big?: boolean
  /** A screenshot people have to read: a tiny one is refused at once. */
  sharp?: boolean
}) {
  const { t } = useTranslation('hub')
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState('')
  const [over, setOver] = useState(false)
  const preview = useMemo(() => (file && isImageFile(file) ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  async function take(next: File | undefined) {
    if (!next) return
    const code = checkFile(next, kind) ?? (sharp && await shotTooSmall(next) ? 'SHOT_SMALL' : null)
    if (code) {
      setProblem(t(`deliv.err.${code}`))
      return
    }
    setProblem('')
    onPick(next)
  }
  const drop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    void take(event.dataTransfer.files[0])
  }
  const shown = problem || error
  return (
    <div className="pp-f">
      <label htmlFor={id}>{label}{optional ? <span className="pp-m ms-1 font-normal">{t('deliv.optional')}</span> : null}</label>
      {hint ? <span className="pp-m pp-s font-normal">{hint}</span> : null}
      <input ref={input} id={id} type="file" accept={accept} className="sr-only" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = '' }} />
      {file ? (
        <div className="flex items-center gap-3 rounded-[var(--pp-r2,14px)] border border-[var(--pp-line)] bg-[var(--pp-card)] p-3">
          {preview ? <img src={preview} alt="" className="size-14 flex-none rounded-[var(--pp-r2,14px)] object-cover" /> : <SoftIcon icon={ImagePlus} on size={56} />}
          <span className="min-w-0 flex-1"><b className="block truncate font-semibold" dir="ltr">{file.name}</b><span className="pp-m pp-s"><bdi dir="ltr">{fileSize(file.size)}</bdi></span></span>
          <PButton kind="g" size="sm" onClick={() => input.current?.click()}>{t('deliv.change')}</PButton>
          <button type="button" className="pp-ib !size-9" aria-label={t('deliv.remove')} onClick={() => onPick(null)}><X size={16} aria-hidden /></button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          className={cn('flex w-full flex-col items-center gap-1 rounded-[var(--pp-r3,20px)] border-2 border-dashed border-[var(--pp-dash)] bg-[var(--pp-tint)] px-4 text-center', big ? 'py-9' : 'py-6', over && 'bg-[var(--pp-soft)]')}
        >
          <ImagePlus size={24} strokeWidth={1.6} aria-hidden className="text-[var(--pp-link)]" />
          <b className="font-semibold">{t('deliv.drop')}</b>
          <span className="pp-m pp-s font-normal">{t('deliv.dropOr')}</span>
        </button>
      )}
      {shown ? <span role="alert" className="pp-err">{shown}</span> : null}
    </div>
  )
}

export const UploadBar = ({ percent }: { percent: number }) => {
  const { t } = useTranslation('hub')
  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      <Meter percent={percent} label={t('deliv.uploading')} />
      <span className="pp-m pp-s">{t('deliv.uploadingPct', { percent })}</span>
    </div>
  )
}

// ── «هو ده؟» ──

export function ConfirmCard({ content, onDone }: { content: MyContent; onDone: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [busy, setBusy] = useState<'' | 'yes' | 'no'>('')
  const [other, setOther] = useState(false)
  const [problem, setProblem] = useState('')

  async function answer(value: 'yes' | 'no') {
    setBusy(value)
    setProblem('')
    try {
      await confirmMyContent(content._id, value)
      toast.success(t(value === 'yes' ? 'deliv.confirm.sentYes' : 'deliv.confirm.sentNo'))
      onDone()
    } catch (error) {
      setProblem(deliveryError(t, error))
      setBusy('')
    }
  }
  return (
    <section className="pp-card flex flex-col gap-3 !border-[var(--pp-dash)] !bg-[var(--pp-tint)]" aria-label={t('deliv.confirm.title')}>
      <div className="flex items-start gap-3">
        <SoftIcon icon={CircleHelp} on size={40} />
        <div className="min-w-0">
          <h2 className="pp-h2 !text-[18px]">{t('deliv.confirm.title')}</h2>
          <p className="mt-1">{t('deliv.confirm.text', { format: contentLabel(t, content.format) })}</p>
          {content.url ? <a href={content.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold"><ExternalLink size={14} aria-hidden /><bdi dir="ltr">{urlHost(content.url)}</bdi></a> : null}
          {content.task.label ? <p className="pp-m pp-s mt-1">{t('deliv.confirm.counted', { task: content.task.label })}</p> : null}
        </div>
      </div>
      {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PButton loading={busy === 'yes'} disabled={Boolean(busy)} onClick={() => void answer('yes')}>{t('deliv.confirm.yes')}</PButton>
        <PButton kind="l" disabled={Boolean(busy)} onClick={() => setOther(true)}>{t('deliv.confirm.other')}</PButton>
        <PButton kind="l" loading={busy === 'no'} disabled={Boolean(busy)} onClick={() => void answer('no')}>{t('deliv.confirm.no')}</PButton>
      </div>
      {other ? <OtherTaskDialog content={content} onClose={() => setOther(false)} onDone={() => { setOther(false); onDone() }} /> : null}
    </section>
  )
}

function OtherTaskDialog({ content, onClose, onDone }: { content: MyContent; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [tasks, setTasks] = useState<TaskCard[] | null>(null)
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    let active = true
    getMyDeliveries()
      .then((r) => active && setTasks(tasksFor(r.data?.due ?? [], content.format)))
      .catch(() => active && setTasks([]))
    return () => {
      active = false
    }
  }, [content.format])

  async function save() {
    const task = tasks?.find((x) => `${x.kind}:${x.item}` === pick)
    if (!task) return
    setBusy(true)
    setProblem('')
    try {
      await confirmMyContent(content._id, 'other', { kind: task.kind, item: task.item })
      toast.success(t('deliv.confirm.sentYes'))
      onDone()
    } catch (error) {
      setProblem(deliveryError(t, error))
      setBusy(false)
    }
  }
  return (
    <PDialog
      title={t('deliv.confirm.otherTitle')}
      lead={t('deliv.confirm.otherText')}
      onClose={onClose}
      footer={<><PButton loading={busy} disabled={!pick} onClick={() => void save()}>{t('deliv.confirm.otherSave')}</PButton><PButton kind="l" onClick={onClose}>{t('deliv.cancel')}</PButton></>}
    >
      {tasks === null ? <p className="pp-m">{t('loading')}</p> : tasks.length === 0 ? <p className="pp-m">{t('deliv.confirm.otherNone')}</p> : (
        <div role="radiogroup" aria-label={t('deliv.confirm.otherTitle')} className="flex flex-col gap-2">
          {tasks.map((x) => {
            const key = `${x.kind}:${x.item}`
            return (
              <button key={key} type="button" role="radio" aria-checked={pick === key} className={cn('pp-pk', pick === key && 'on')} onClick={() => setPick(key)}>
                <Thumb src={x.product?.image} size={44} />
                <span className="min-w-0 flex-1 text-start"><b className="block font-semibold">{x.required.text}</b><span className="pp-m pp-s block">{[x.title, x.product?.name].filter(Boolean).join(' · ')}</span></span>
              </button>
            )
          })}
        </div>
      )}
      {problem ? <p role="alert" className="pp-alert mt-3">{problem}</p> : null}
    </PDialog>
  )
}

// ── «عدّلته، سلّم تاني» ──

export function ResubmitDialog({ content, onClose, onDone }: { content: MyContent; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [url, setUrl] = useState('')
  const [shots, setShots] = useState<File[]>([])
  const [postShot, setPostShot] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [problem, setProblem] = useState('')
  const [linkError, setLinkError] = useState('')

  async function send() {
    setBusy(true)
    setProblem('')
    setLinkError('')
    try {
      await resubmitMyContent(content._id, { url: url.trim() || undefined, statShots: shots, postShot }, setPercent)
      toast.success(t('deliv.resubmit.sent'))
      onDone()
    } catch (error) {
      const text = deliveryError(t, error)
      if (/LINK/.test((error as { code?: string }).code ?? '')) setLinkError(text)
      else setProblem(text)
      setBusy(false)
    }
  }
  return (
    <PDialog
      title={t('deliv.resubmit.title')}
      lead={t('deliv.resubmit.text')}
      onClose={onClose}
      footer={<><PButton loading={busy} onClick={() => void send()}>{t('deliv.resubmit.send')}</PButton><PButton kind="l" onClick={onClose}>{t('deliv.cancel')}</PButton></>}
    >
      <div className="flex flex-col gap-4">
        {content.note ? <div className="pp-ex"><b>{t('deliv.teamNote')}</b><p>{content.note}</p></div> : null}
        <Field label={`${t('deliv.resubmit.newLink')} ${t('deliv.optional')}`} ltr inputMode="url" placeholder="https://" value={url} error={linkError} onChange={(e) => setUrl(e.target.value)} />
        <FilePick label={t('deliv.resubmit.newPostShot')} kind="screenshot" accept="image/*" file={postShot} onPick={setPostShot} optional sharp />
        <ShotsPick label={t('deliv.resubmit.newShot')} files={shots} onPick={setShots} optional />
        {busy && (shots.length || postShot) ? <UploadBar percent={percent} /> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      </div>
    </PDialog>
  )
}

export const ProductMini = ({ card }: { card: TaskCard }) => (
  <div className="flex items-center gap-3">
    <Thumb src={card.product?.image} />
    <div className="min-w-0"><b dir="auto" className="block truncate text-start font-semibold">{card.product?.name ?? card.title}</b><span className="pp-m pp-s">{card.title}</span></div>
  </div>
)
