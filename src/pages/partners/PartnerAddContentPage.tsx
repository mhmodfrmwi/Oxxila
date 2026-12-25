// «ضيف بوست» / «ضيف ستوري»: a link or a story file, a screenshot of the numbers, and what it counts for.
import { BarChart3, Check, CircleDashed, Clapperboard, Film, Send, Sparkles, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { addMyContent, getMyDeliveries } from '../../api/partnerDeliveries'
import { FilePick, PlatformIcon, UploadBar } from '../../components/partners/deliveries/parts'
import { cairoDay, deliveryError, fileSize, tasksFor } from '../../components/partners/deliveries/helpers'
import { PostShotPick } from '../../components/partners/deliveries/PostShotPick'
import { ShotsPick } from '../../components/partners/deliveries/ShotsPick'
import { AccountsGate } from '../../components/partners/setup/Accounts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Field, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError, Thumb } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_DELIVERIES_PATH, partnerTaskPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { isStopped, isVideoFile, VIDEO_ACCEPT } from '../../lib/mediaUploads'
import { sendVideo } from '../../lib/sendVideo'
import { cn } from '../../lib/cn'
import type { DeliveriesPayload, NoFileReason, TaskKind } from '../../types/partnerDeliveries'

/** Where the post went up: only changes the example link; the server reads the platform from the link. */
const PLATFORMS = [
  { key: 'instagram', example: 'https://www.instagram.com/reel/…' },
  { key: 'tiktok', example: 'https://www.tiktok.com/@you/video/…' },
  { key: 'facebook', example: 'https://www.facebook.com/…' },
] as const
type Platform = (typeof PLATFORMS)[number]['key']

const isKind = (value: string | null): value is TaskKind => value === 'campaign' || value === 'batch'

export function PartnerAddContentPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const [params] = useSearchParams()
  const { data, failed, reload } = useLoad(getMyDeliveries)
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const type = params.get('type') === 'story' ? 'story' : 'post'
  const kind = params.get('kind')
  const item = params.get('item') ?? ''
  const gated = Boolean(shell.social.missing?.length)
  const start = isKind(kind) && item ? `${kind}:${item}` : ''
  return (
    <DashPage how="deliveries" title={t(type === 'story' ? 'deliv.add.storyTitle' : 'deliv.add.postTitle')} sub={t(type === 'story' ? 'deliv.add.storySub' : 'deliv.add.postSub')} back={isKind(kind) && item ? partnerTaskPath(kind, item) : PARTNERS_DELIVERIES_PATH} gated={gated}>
      {gated ? <AccountsGate /> : failed && !data ? <LoadError onRetry={reload} /> : !data ? <Skeleton className="h-64" /> : <Form key={`${type}-${start}`} type={type} start={start} data={data} />}
    </DashPage>
  )
}

function Form({ type, start, data }: { type: 'post' | 'story'; start: string; data: DeliveriesPayload }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [, setParams] = useSearchParams()
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [url, setUrl] = useState('')
  const [format, setFormat] = useState<'post' | 'reel'>('reel')
  const [stats, setStats] = useState<File[]>([])
  const [postShot, setPostShot] = useState<File | null>(null)
  const [video, setVideo] = useState<File | null>(null)
  const [story, setStory] = useState<File | null>(null)
  const formatOfTask = type === 'story' ? 'story' : format
  const tasks = tasksFor(data.due, formatOfTask)
  const first = tasks.find((x) => `${x.kind}:${x.item}` === start) ?? tasks[0]
  const [picked, setPicked] = useState(start ? start : first ? `${first.kind}:${first.item}` : 'none')
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [problem, setProblem] = useState('')
  const [linkError, setLinkError] = useState('')
  const [statsError, setStatsError] = useState('')
  const [postError, setPostError] = useState('')
  const [fileError, setFileError] = useState('')
  /** «الملف مش معايا»: null while they have it. */
  const [noFile, setNoFile] = useState<NoFile | null>(null)
  /** After the content itself is in: the original video on its way. */
  const [sending, setSending] = useState<{ percent: number; waiting: boolean } | null>(null)
  const stop = useRef<AbortController | null>(null)

  // If the choice is not valid for this format any more (a story task for a post), fall back to the first or free.
  const valid = picked === 'none' || tasks.some((x) => `${x.kind}:${x.item}` === picked)
  const choice = valid ? picked : first ? `${first.kind}:${first.item}` : 'none'
  const picks = tasks.find((x) => `${x.kind}:${x.item}` === choice)
  // Instagram gives this account's numbers by itself.
  const auto = type === 'post' && data.autoNumbers && platform === 'instagram' && !/facebook|fb\.|tiktok/i.test(url)
  const mayVideo = type === 'post' && (format === 'reel' || platform === 'tiktok')
  // The video of a task is part of the delivery; for free content it is a favour.
  const mustVideo = mayVideo && Boolean(picks)
  const missing = (type === 'story' || mustVideo) && noFile ? noFile : null

  function switchType(next: 'post' | 'story') {
    setParams((old) => {
      const p = new URLSearchParams(old)
      p.set('type', next)
      return p
    }, { replace: true })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setProblem('')
    setLinkError('')
    setStatsError('')
    setPostError('')
    setFileError('')
    if (type === 'post' && !url.trim()) return setLinkError(t('deliv.err.BAD_LINK'))
    if (type === 'post' && !postShot) return setPostError(t('deliv.err.POST_SHOT'))
    if (type === 'post' && !auto && !stats.length) return setStatsError(t('deliv.err.SCREENSHOT_REQUIRED'))
    if (missing && !missing.reason) return setFileError(t('deliv.noFile.pick'))
    if (missing?.reason === 'other' && !missing.note.trim()) return setFileError(t('deliv.err.NOTE_REQUIRED'))
    if (type === 'story' && !story && !missing) return setFileError(t('deliv.err.FILE_REQUIRED'))
    if (type === 'story' && !story && !stats.length) return setStatsError(t('deliv.err.SCREENSHOT_REQUIRED'))
    if (mustVideo && !video && !missing) return setFileError(t('deliv.err.FILE_REQUIRED'))
    const done = (text: string) => {
      toast.success(text)
      void navigate(picks ? partnerTaskPath(picks.kind, picks.item) : PARTNERS_DELIVERIES_PATH)
    }
    setBusy(true)
    let sent
    try {
      sent = (await addMyContent({
        type,
        url: type === 'post' ? url : undefined,
        format: type === 'post' ? format : undefined,
        task: picks ? { kind: picks.kind, item: picks.item } : 'none',
        statShots: stats,
        postShot: type === 'post' ? postShot : null,
        story: missing ? null : story,
        videoNext: mayVideo && Boolean(video) && !missing,
        noFile: missing?.reason ? { reason: missing.reason, note: missing.note } : null,
      }, setPercent)).data!
    } catch (error) {
      const text = deliveryError(t, error)
      const code = (error as { code?: string }).code
      if (code === 'BAD_LINK' || code === 'DUPLICATE_LINK') setLinkError(text)
      else if (code === 'SCREENSHOT_REQUIRED') setStatsError(text)
      else if (code === 'POST_SHOT') setPostError(text)
      else if (code === 'FILE_REQUIRED' || code === 'NOTE_REQUIRED') {
        // The link itself is a reel: show the video step it needs.
        if (type === 'post') setFormat('reel')
        setFileError(text)
      }
      else setProblem(text)
      setBusy(false)
      return
    }
    if (!mayVideo || !video || missing || !sent.file.send) return done(t('deliv.add.sent'))
    // The content is in already; the video goes after it, in pieces, and stopping it loses nothing else.
    const control = new AbortController()
    stop.current = control
    setSending({ percent: 0, waiting: false })
    try {
      await sendVideo(sent._id, video, (p, waiting) => setSending({ percent: p, waiting }), control.signal)
      done(t('deliv.add.sent'))
    } catch (error) {
      done(t(isStopped(error) && !mustVideo ? 'deliv.add.sent' : 'deliv.add.sentNoVideo'))
    }
  }

  const where = PLATFORMS.find((x) => x.key === platform) ?? PLATFORMS[0]
  const summary = t('deliv.add.summary', {
    what: t(type === 'story' ? 'deliv.format.story' : platform === 'tiktok' ? 'deliv.add.video' : `deliv.format.${format}`),
    where: t(`deliv.platform.${type === 'story' ? 'instagram' : platform}`),
    task: picks ? picks.title : t('deliv.freeTag'),
  })
  return (
    <form onSubmit={(e) => void submit(e)} className="mx-auto flex w-full max-w-[720px] flex-col gap-3.5" noValidate>
      <div role="group" aria-label={t('deliv.add.kindAria')} className="pp-seg self-start">
        <button type="button" aria-pressed={type === 'post'} onClick={() => switchType('post')}><Clapperboard size={16} aria-hidden />{t('deliv.ownPost')}</button>
        <button type="button" aria-pressed={type === 'story'} onClick={() => switchType('story')}><CircleDashed size={16} aria-hidden />{t('deliv.story')}</button>
      </div>

      <Step n={1} title={t('deliv.add.task')} hint={t('deliv.add.taskHint')}>
        <div role="radiogroup" aria-label={t('deliv.add.task')} className="grid gap-2.5 sm:grid-cols-2">
          {tasks.map((x) => {
            const key = `${x.kind}:${x.item}`
            return (
              <Choice key={key} on={choice === key} onPick={() => setPicked(key)}>
                <Thumb src={x.product?.image} size={42} />
                <span className="min-w-0 flex-1">
                  <b className="block font-semibold">{x.required.text}</b>
                  <span className="pp-m block truncate text-[12.5px]">{t(x.kind === 'batch' ? 'pWork.fromBatch' : 'pWork.fromCampaign')} · {x.title}</span>
                  {x.delivery.deliverBy ? <span className="block text-[12px] font-semibold text-[var(--pp-wa)]">{t('pWork.dueBy', { date: cairoDay(x.delivery.deliverBy, i18n.language) })}</span> : null}
                </span>
              </Choice>
            )
          })}
          <Choice on={choice === 'none'} onPick={() => setPicked('none')}>
            <span className="pp-ti !size-[42px]"><Sparkles size={19} strokeWidth={1.8} aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <b className="block font-semibold">{t('deliv.add.freeTitle')}</b>
              <span className="pp-m block text-[12.5px]">{t('deliv.add.freeSub')}</span>
            </span>
          </Choice>
        </div>
      </Step>

      {type === 'post' ? (
        <>
          <Step n={2} title={t('deliv.add.where')}>
            <div role="radiogroup" aria-label={t('deliv.add.where')} className="grid grid-cols-3 gap-2.5">
              {PLATFORMS.map((x) => (
                <Choice key={x.key} on={platform === x.key} onPick={() => { setPlatform(x.key); if (x.key === 'tiktok') setFormat('reel') }} center>
                  <PlatformIcon platform={x.key} />
                  <b className="text-[13.5px] font-semibold">{t(`deliv.platform.${x.key}`)}</b>
                </Choice>
              ))}
            </div>
          </Step>
          <Step n={3} title={t('deliv.add.linkStep')}>
            <Field label={t('deliv.add.link')} ltr inputMode="url" autoComplete="off" placeholder={where.example} value={url} error={linkError} onChange={(e) => setUrl(e.target.value)} />
            {platform === 'tiktok' ? null : (
              <div role="radiogroup" aria-label={t('deliv.add.formatAria')} className="flex flex-wrap gap-2">
                {(['reel', 'post'] as const).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={format === f} className={cn('pp-chip', format === f && 'on')} onClick={() => setFormat(f)}>{t(`deliv.format.${f}`)}</button>
                ))}
              </div>
            )}
          </Step>
          <Step n={4} title={t('deliv.add.proofStep')}>
            <PostShotPick file={postShot} onPick={(f) => { setPostShot(f); setPostError('') }} error={postError} image={picks?.product?.image} />
            <div className="border-t border-[var(--pp-line)] pt-4">
              <ShotsPick label={t('deliv.add.stats')} hint={t(auto ? 'deliv.add.statsAuto' : 'deliv.add.statsHint')} files={stats} onPick={(f) => { setStats(f); setStatsError('') }} error={statsError} optional={auto} />
            </div>
            <WhereNumbers text={t(platform === 'tiktok' ? 'deliv.add.whereTiktok' : platform === 'facebook' ? 'deliv.add.whereFacebook' : 'deliv.add.whereInstagram')} />
          </Step>
          {mayVideo ? (
            <Step n={5} title={t('deliv.add.videoStep')} hint={t('deliv.add.videoLead')} optional={!mustVideo}>
              {missing ? null : <VideoPick file={video} onPick={(f) => { setVideo(f); setFileError('') }} />}
              {mustVideo && !video ? <NoFilePart value={noFile} reasons={['deleted', 'other']} onChange={(v) => { setNoFile(v); setFileError('') }} /> : null}
              {fileError ? <span role="alert" className="pp-err">{fileError}</span> : null}
            </Step>
          ) : null}
        </>
      ) : (
        <Step n={2} title={t('deliv.add.storyStep')}>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            {missing ? null : <FilePick label={t('deliv.add.storyFile')} hint={t('deliv.add.storyFileHint')} kind="story" accept="image/*,video/mp4,video/quicktime,video/webm,.mov,.heic" file={story} onPick={(f) => { setStory(f); setFileError('') }} error={fileError} />}
            <ShotsPick label={t('deliv.add.storyShot')} hint={t(missing ? 'deliv.add.storyShotMust' : 'deliv.add.storyShotHint')} files={stats} onPick={(f) => { setStats(f); setStatsError('') }} error={statsError} optional={!missing} />
          </div>
          {story ? null : <NoFilePart value={noFile} reasons={['vanished', 'deleted', 'other']} onChange={(v) => { setNoFile(v); setFileError('') }} />}
          {missing && fileError ? <span role="alert" className="pp-err">{fileError}</span> : null}
          <WhereNumbers text={t('deliv.add.whereStory')} />
        </Step>
      )}

      <section className="pp-card flex flex-col gap-3">
        <p className="flex items-start gap-2.5 text-[14px]"><Send size={17} aria-hidden className="mt-0.5 flex-none text-[var(--pp-link)] rtl:-scale-x-100" /><span>{summary}</span></p>
        {sending ? (
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <b className="flex items-center gap-2 text-[14px] font-semibold"><Check size={16} strokeWidth={2.4} aria-hidden className="pp-okc" />{t('deliv.add.sendingVideo')}</b>
            <UploadBar percent={sending.percent} />
            {sending.waiting ? <span className="pp-m pp-s">{t('deliv.video.waiting')}</span> : null}
          </div>
        ) : busy ? <UploadBar percent={percent} /> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
        <div className="flex flex-wrap gap-2">
          {sending ? <PButton kind="l" size="lg" onClick={() => stop.current?.abort()}>{t(mustVideo ? 'deliv.add.laterVideo' : 'deliv.add.skipVideo')}</PButton> : <>
            <PButton type="submit" size="lg" icon={Send} loading={busy}>{t('deliv.add.submit')}</PButton>
            <PLink kind="l" size="lg" to={PARTNERS_DELIVERIES_PATH}>{t('deliv.cancel')}</PLink>
          </>}
        </div>
      </section>
    </form>
  )
}

interface NoFile { reason: NoFileReason | null; note: string }

/** «الملف مش معايا»: a quiet link that asks why, so the delivery can go on without it. */
function NoFilePart({ value, reasons, onChange }: { value: NoFile | null; reasons: NoFileReason[]; onChange: (value: NoFile | null) => void }) {
  const { t } = useTranslation('hub')
  if (!value) return <button type="button" className="pp-uline min-h-9 self-start text-[13.5px]" onClick={() => onChange({ reason: null, note: '' })}>{t('deliv.noFile.link')}</button>
  return (
    <div className="flex flex-col gap-3 rounded-[var(--pp-r2,14px)] border border-[var(--pp-line)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <b className="text-[14px] font-semibold">{t('deliv.noFile.title')}</b>
        <button type="button" className="pp-uline min-h-9 text-[13.5px]" onClick={() => onChange(null)}>{t('deliv.noFile.back')}</button>
      </div>
      <div role="radiogroup" aria-label={t('deliv.noFile.title')} className="flex flex-wrap gap-2">
        {reasons.map((r) => <button key={r} type="button" role="radio" aria-checked={value.reason === r} className={cn('pp-chip', value.reason === r && 'on')} onClick={() => onChange({ ...value, reason: r })}>{t(`deliv.noFile.${r}`)}</button>)}
      </div>
      {value.reason === 'other' ? <Field label={t('deliv.noFile.note')} value={value.note} maxLength={300} onChange={(e) => onChange({ ...value, note: e.target.value })} /> : null}
    </div>
  )
}

/** Where the screen with the numbers is, for the app they posted on. */
function WhereNumbers({ text }: { text: string }) {
  const { t } = useTranslation('hub')
  return (
    <p className="flex items-start gap-2.5 rounded-[var(--pp-r2,14px)] bg-[var(--pp-tint)] px-3.5 py-3 text-[13.5px]">
      <BarChart3 size={17} strokeWidth={1.8} aria-hidden className="mt-0.5 flex-none text-[var(--pp-link)]" />
      <span><b className="font-semibold">{t('deliv.add.whereTitle')}</b> {text}</span>
    </p>
  )
}

const MAX_VIDEO_MB = 1024

function VideoPick({ file, onPick }: { file: File | null; onPick: (file: File | null) => void }) {
  const { t } = useTranslation('hub')
  const input = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState('')
  function take(next: File | undefined) {
    if (!next) return
    if (!isVideoFile(next)) return setProblem(t('deliv.video.notVideo'))
    if (next.size > MAX_VIDEO_MB * 1024 * 1024) return setProblem(t('deliv.video.tooBig'))
    setProblem('')
    onPick(next)
  }
  return (
    <div className="pp-f">
      <input ref={input} type="file" accept={VIDEO_ACCEPT} aria-label={t('deliv.add.videoPick')} className="sr-only" onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
      {file ? (
        <div className="flex items-center gap-3 rounded-[var(--pp-r2,14px)] border border-[var(--pp-line)] p-3">
          <span className="pp-soft on" style={{ width: 44, height: 44 }}><Film size={20} strokeWidth={1.7} aria-hidden /></span>
          <span className="min-w-0 flex-1"><b className="block truncate font-semibold" dir="ltr">{file.name}</b><span className="pp-m pp-s"><bdi dir="ltr">{fileSize(file.size)}</bdi></span></span>
          <button type="button" className="pp-ib !size-9" aria-label={t('deliv.remove')} onClick={() => onPick(null)}><X size={16} aria-hidden /></button>
        </div>
      ) : <PButton kind="l" icon={Film} className="self-start" onClick={() => input.current?.click()}>{t('deliv.add.videoPick')}</PButton>}
      {problem ? <span role="alert" className="pp-err">{problem}</span> : null}
    </div>
  )
}

/** A numbered part of the form. */
function Step({ n, title, hint, optional, children }: { n: number; title: string; hint?: string; optional?: boolean; children: ReactNode }) {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card flex flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-8 flex-none items-center justify-center rounded-full bg-[var(--pp-brand)] text-sm font-semibold text-white">{n}</span>
        <div className="min-w-0">
          <h2 className="pp-h2">{title}{optional ? <span className="pp-m ms-1.5 text-xs font-normal">({t('deliv.add.optional')})</span> : null}</h2>
          {hint ? <p className="pp-m text-[12.5px]">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  )
}

/** A card you pick from a group, like a radio button. */
function Choice({ on, onPick, center, children }: { on: boolean; onPick: () => void; center?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={cn('relative flex items-center gap-3 rounded-[var(--pp-r3,20px)] border-[1.5px] p-3 text-start transition-colors', center && 'flex-col justify-center gap-1.5 text-center', on ? 'border-[var(--pp-brand)] bg-[var(--pp-tint)]' : 'border-[var(--pp-line)] hover:border-[var(--pp-edge)] hover:bg-[var(--pp-tint)]')}
    >
      {children}
      {on ? <span className="absolute top-2 end-2 flex size-5 items-center justify-center rounded-full bg-[var(--pp-brand)] text-white"><Check size={12} strokeWidth={3} aria-hidden /></span> : null}
    </button>
  )
}
