// «ضيف بوست» / «ضيف ستوري»: a link or a story file, a screenshot of the numbers, and what it counts for.
import { Check, CircleDashed, Clapperboard, Send, Sparkles } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { addMyContent, getMyDeliveries } from '../../api/partnerDeliveries'
import { FilePick, PlatformIcon, UploadBar } from '../../components/partners/deliveries/parts'
import { cairoDay, deliveryError, tasksFor } from '../../components/partners/deliveries/helpers'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Field, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Consent, LoadError, Thumb } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_DELIVERIES_PATH, partnerTaskPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { DeliveriesPayload, TaskKind } from '../../types/partnerDeliveries'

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
  const start = isKind(kind) && item ? `${kind}:${item}` : ''
  return (
    <DashPage how="deliveries" title={t(type === 'story' ? 'deliv.add.storyTitle' : 'deliv.add.postTitle')} sub={t(type === 'story' ? 'deliv.add.storySub' : 'deliv.add.postSub')} back={isKind(kind) && item ? partnerTaskPath(kind, item) : PARTNERS_DELIVERIES_PATH}>
      {failed && !data ? <LoadError onRetry={reload} /> : !data ? <Skeleton className="h-64" /> : <Form key={`${type}-${start}`} type={type} start={start} data={data} />}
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
  const [shot, setShot] = useState<File | null>(null)
  const [story, setStory] = useState<File | null>(null)
  const [consent, setConsent] = useState(false)
  const formatOfTask = type === 'story' ? 'story' : format
  const tasks = tasksFor(data.due, formatOfTask)
  const first = tasks.find((x) => `${x.kind}:${x.item}` === start) ?? tasks[0]
  const [picked, setPicked] = useState(start ? start : first ? `${first.kind}:${first.item}` : 'none')
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [problem, setProblem] = useState('')
  const [linkError, setLinkError] = useState('')
  const [shotError, setShotError] = useState('')

  // If the choice is not valid for this format any more (a story task for a post), fall back to the first or free.
  const valid = picked === 'none' || tasks.some((x) => `${x.kind}:${x.item}` === picked)
  const choice = valid ? picked : first ? `${first.kind}:${first.item}` : 'none'
  const picks = tasks.find((x) => `${x.kind}:${x.item}` === choice)
  const igFree = data.meta.igTags && /instagram\.com/i.test(url)
  const shotRequired = type === 'post' && !igFree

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
    setShotError('')
    if (type === 'post' && !url.trim()) return setLinkError(t('deliv.err.BAD_LINK'))
    if (type === 'story' && !story && !shot) return setProblem(t('deliv.err.STORY_NEEDS'))
    if (shotRequired && !shot) return setShotError(t('deliv.err.SCREENSHOT_REQUIRED'))
    setBusy(true)
    try {
      await addMyContent({
        type,
        url: type === 'post' ? url : undefined,
        format: type === 'post' ? format : undefined,
        task: picks ? { kind: picks.kind, item: picks.item } : 'none',
        adsConsent: !picks && consent,
        screenshot: shot,
        story,
      }, setPercent)
      toast.success(t('deliv.add.sent'))
      navigate(picks ? partnerTaskPath(picks.kind, picks.item) : PARTNERS_DELIVERIES_PATH)
    } catch (error) {
      const text = deliveryError(t, error)
      const code = (error as { code?: string }).code
      if (code === 'BAD_LINK' || code === 'DUPLICATE_LINK') setLinkError(text)
      else if (code === 'SCREENSHOT_REQUIRED') setShotError(text)
      else setProblem(text)
      setBusy(false)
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
        {!picks ? <AdsConsent checked={consent} onChange={setConsent} /> : null}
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
          <Step n={4} title={t('deliv.add.shotStep')} optional={!shotRequired}>
            <FilePick
              label={t('deliv.add.shot')}
              hint={igFree ? t('deliv.add.shotHintIg') : t('deliv.add.shotHint')}
              kind="screenshot"
              accept="image/*"
              file={shot}
              onPick={(f) => { setShot(f); setShotError('') }}
              error={shotError}
              optional={!shotRequired}
            />
          </Step>
        </>
      ) : (
        <Step n={2} title={t('deliv.add.storyStep')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <FilePick label={t('deliv.add.storyFile')} hint={t('deliv.add.storyFileHint')} kind="story" accept="image/*,video/mp4,video/quicktime,video/webm,.mov,.heic" file={story} onPick={setStory} optional big />
            <FilePick label={t('deliv.add.storyShot')} hint={t('deliv.add.storyShotHint')} kind="screenshot" accept="image/*" file={shot} onPick={(f) => { setShot(f); setShotError('') }} error={shotError} optional big />
          </div>
        </Step>
      )}

      <section className="pp-card flex flex-col gap-3">
        <p className="flex items-start gap-2.5 text-[14px]"><Send size={17} aria-hidden className="mt-0.5 flex-none text-[var(--pp-link)] rtl:-scale-x-100" /><span>{summary}</span></p>
        {busy && (shot || story) ? <UploadBar percent={percent} /> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
        <div className="flex flex-wrap gap-2">
          <PButton type="submit" size="lg" icon={Send} loading={busy}>{t('deliv.add.submit')}</PButton>
          <PLink kind="l" size="lg" to={PARTNERS_DELIVERIES_PATH}>{t('deliv.cancel')}</PLink>
        </div>
      </section>
    </form>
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

function AdsConsent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const { t } = useTranslation('hub')
  return <Consent checked={checked} onChange={onChange} text={t('deliv.add.ads')} />
}
