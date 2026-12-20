// Pieces of the deliveries pages: state tags, steps, task cards, the file picker, «هو ده؟», send again.
import { CalendarClock, Camera, Check, CircleDashed, CircleHelp, Clapperboard, ExternalLink, ImagePlus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { confirmMyContent, getMyDeliveries, resubmitMyContent } from '../../../api/partnerDeliveries'
import { partnerTaskPath } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import type { ContentStatus, DeliveryState, MyContent, TaskCard, TaskStep } from '../../../types/partnerDeliveries'
import { Thumb } from '../workParts'
import { Field, Meter, PButton, PDialog, PLink, SoftIcon, Tag } from '../ui'
import { cairoDay, checkFile, contentLabel, contentTone, deliveryError, fileSize, isImageFile, leftText, stateTone, tasksFor, urlHost, type PickKind } from './helpers'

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

export function TaskCardView({ card }: { card: TaskCard }) {
  const { t, i18n } = useTranslation('hub')
  const d = card.delivery
  const left = d.state === 'due' || d.state === 'late' || d.state === 'changes' ? leftText(t, d) : ''
  const cta = d.state === 'due' || d.state === 'late' ? 'deliv.cta.deliver' : d.state === 'changes' ? 'deliv.cta.fix' : 'deliv.cta.details'
  return (
    <article className="pp-card pp-wc flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <StateTag state={d.state} />
        {left ? <Tag tone={d.state === 'late' ? 'no' : 'wa'}><CalendarClock size={13} strokeWidth={1.8} aria-hidden />{left}</Tag> : null}
      </div>
      <div className="flex items-center gap-3">
        <Thumb src={card.product?.image} size={52} />
        <div className="min-w-0">
          <h3 className="text-[16px] leading-[1.5] font-semibold">{card.required.text}</h3>
          <p className="pp-m truncate">{[card.title, card.product?.name].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <p className="pp-m pp-s">
        {d.deliverBy ? t('deliv.deadline', { date: cairoDay(d.deliverBy, i18n.language) }) : t(d.state === 'waiting_product' ? 'deliv.waitProduct' : 'deliv.noDeadline')}
      </p>
      {card.waiting ? <p className="pp-tag wa w-fit"><CircleHelp size={13} aria-hidden />{t('deliv.confirm.chip')}</p> : null}
      <PLink to={partnerTaskPath(card.kind, card.item)} full kind={d.state === 'due' || d.state === 'late' || d.state === 'changes' ? 'p' : 'l'} className="mt-auto">{t(cta)}</PLink>
    </article>
  )
}

/** One delivered content: what, for which task, when, and where it stands. */
export function ContentRow({ c, action }: { c: MyContent; action?: ReactNode }) {
  const { t, i18n } = useTranslation('hub')
  const Icon = c.format === 'reel' ? Clapperboard : c.format === 'story' ? CircleDashed : Camera
  const sub = [c.task.label || t('deliv.free'), cairoDay(c.postedAt ?? c.createdAt, i18n.language)].filter(Boolean).join(' · ')
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
      <span className={cn('pp-ti', c.format === 'story' ? 't-wa' : 't-v')}><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <b className="block truncate font-semibold">
          {contentLabel(t, c.format)}
          {c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer" className="pp-m ms-2 inline-flex items-center gap-1 text-[13px] font-normal"><ExternalLink size={13} aria-hidden /><bdi dir="ltr">{urlHost(c.url)}</bdi></a> : null}
        </b>
        <span className="pp-m pp-s">{sub}</span>
      </span>
      <span className="flex flex-none items-center gap-2">{c.late ? <Tag tone="gr">{t('deliv.lateTag')}</Tag> : null}<ContentTag status={c.status} />{action}</span>
    </li>
  )
}

// ── Files ──

export function FilePick({ label, hint, kind, accept, file, onPick, error, optional, big }: {
  label: string
  hint?: string
  kind: PickKind
  accept: string
  file: File | null
  onPick: (file: File | null) => void
  error?: string
  optional?: boolean
  big?: boolean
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

  function take(next: File | undefined) {
    if (!next) return
    const code = checkFile(next, kind)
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
    take(event.dataTransfer.files[0])
  }
  const shown = problem || error
  return (
    <div className="pp-f">
      <label htmlFor={id}>{label}{optional ? <span className="pp-m ms-1 font-normal">{t('deliv.optional')}</span> : null}</label>
      {hint ? <span className="pp-m pp-s font-normal">{hint}</span> : null}
      <input ref={input} id={id} type="file" accept={accept} className="sr-only" onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--pp-line)] bg-[var(--pp-card)] p-3">
          {preview ? <img src={preview} alt="" className="size-14 flex-none rounded-xl object-cover" /> : <SoftIcon icon={ImagePlus} on size={56} />}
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
          className={cn('flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-[var(--pp-dash)] bg-[var(--pp-tint)] px-4 text-center', big ? 'py-9' : 'py-6', over && 'bg-[var(--pp-soft)]')}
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
  const [shot, setShot] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [problem, setProblem] = useState('')
  const [linkError, setLinkError] = useState('')

  async function send() {
    setBusy(true)
    setProblem('')
    setLinkError('')
    try {
      await resubmitMyContent(content._id, { url: url.trim() || undefined, screenshot: shot }, setPercent)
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
        <FilePick label={t('deliv.resubmit.newShot')} kind="screenshot" accept="image/*" file={shot} onPick={setShot} optional />
        {busy && shot ? <UploadBar percent={percent} /> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      </div>
    </PDialog>
  )
}

export const ProductMini = ({ card }: { card: TaskCard }) => (
  <div className="flex items-center gap-3">
    <Thumb src={card.product?.image} />
    <div className="min-w-0"><b className="block truncate font-semibold">{card.product?.name ?? card.title}</b><span className="pp-m pp-s">{card.title}</span></div>
  </div>
)
