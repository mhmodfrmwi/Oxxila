// «ضيف بوست» / «ضيف ستوري»: a link or a story file, a screenshot of the numbers, and what it counts for.
import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { addMyContent, getMyDeliveries } from '../../api/partnerDeliveries'
import { FilePick, UploadBar } from '../../components/partners/deliveries/parts'
import { deliveryError, tasksFor } from '../../components/partners/deliveries/helpers'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Field, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Consent, LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_DELIVERIES_PATH, partnerTaskPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { DeliveriesPayload, TaskKind } from '../../types/partnerDeliveries'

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
    <DashPage title={t(type === 'story' ? 'deliv.add.storyTitle' : 'deliv.add.postTitle')} sub={t(type === 'story' ? 'deliv.add.storySub' : 'deliv.add.postSub')} back={isKind(kind) && item ? partnerTaskPath(kind, item) : PARTNERS_DELIVERIES_PATH}>
      {failed && !data ? <LoadError onRetry={reload} /> : !data ? <Skeleton className="h-64" /> : <Form key={`${type}-${start}`} type={type} start={start} data={data} />}
    </DashPage>
  )
}

function Form({ type, start, data }: { type: 'post' | 'story'; start: string; data: DeliveriesPayload }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [, setParams] = useSearchParams()
  const selectId = useId()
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

  return (
    <form onSubmit={(e) => void submit(e)} className="pp-card mx-auto flex w-full max-w-[640px] flex-col gap-5" noValidate>
      <div role="group" aria-label={t('deliv.add.kindAria')} className="flex flex-wrap gap-2">
        <button type="button" className="pp-chip" aria-pressed={type === 'post'} onClick={() => switchType('post')}>{t('deliv.postOrReel')}</button>
        <button type="button" className="pp-chip" aria-pressed={type === 'story'} onClick={() => switchType('story')}>{t('deliv.story')}</button>
      </div>

      {type === 'post' ? (
        <>
          <Field label={t('deliv.add.link')} ltr inputMode="url" autoComplete="off" placeholder="https://www.instagram.com/reel/…" value={url} error={linkError} onChange={(e) => setUrl(e.target.value)} />
          <div role="radiogroup" aria-label={t('deliv.add.formatAria')} className="flex flex-wrap gap-2">
            {(['reel', 'post'] as const).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={format === f} className={cn('pp-chip', format === f && 'on')} onClick={() => setFormat(f)}>{t(`deliv.format.${f}`)}</button>
            ))}
          </div>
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
        </>
      ) : (
        <>
          <FilePick label={t('deliv.add.storyFile')} hint={t('deliv.add.storyFileHint')} kind="story" accept="image/*,video/mp4,video/quicktime,video/webm,.mov,.heic" file={story} onPick={setStory} optional big />
          <FilePick label={t('deliv.add.storyShot')} hint={t('deliv.add.storyShotHint')} kind="screenshot" accept="image/*" file={shot} onPick={(f) => { setShot(f); setShotError('') }} error={shotError} optional big />
        </>
      )}

      <div className="pp-f">
        <label htmlFor={selectId}>{t('deliv.add.task')}</label>
        <select id={selectId} className="pp-in" value={choice} onChange={(e) => setPicked(e.target.value)}>
          {tasks.map((x) => (
            <option key={`${x.kind}:${x.item}`} value={`${x.kind}:${x.item}`}>{[x.required.text, x.title, x.product?.name].filter(Boolean).join(' · ')}</option>
          ))}
          <option value="none">{t('deliv.add.free')}</option>
        </select>
        {!picks ? <span className="pp-m pp-s font-normal">{t('deliv.add.freeHint')}</span> : null}
      </div>
      {!picks ? <AdsConsent checked={consent} onChange={setConsent} /> : null}

      {busy && (shot || story) ? <UploadBar percent={percent} /> : null}
      {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PButton type="submit" size="lg" loading={busy}>{t(type === 'story' ? 'deliv.add.sendStory' : 'deliv.add.sendPost')}</PButton>
        <PLink kind="l" size="lg" to={PARTNERS_DELIVERIES_PATH}>{t('deliv.cancel')}</PLink>
      </div>
    </form>
  )
}

function AdsConsent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const { t } = useTranslation('hub')
  return <Consent checked={checked} onChange={onChange} text={t('deliv.add.ads')} />
}
