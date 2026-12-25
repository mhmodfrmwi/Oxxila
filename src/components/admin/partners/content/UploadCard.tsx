// One upload task as three steps: get the video, drop it here, and it is kept in the partner's folder.
import { CheckCircle2, CloudDownload, ExternalLink, FolderOpen, Hand, MessageCircleQuestion, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { askOriginal, claimFile, fetchFile, noFileNeeded, releaseFile, uploadContentFile } from '../../../../api/partnerContent.admin'
import { adminContentPath, adminLibraryFolderPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import { addUploads, isVideoFile, resumeUpload, useMediaUploads } from '../../../../lib/mediaUploads'
import type { UploadRow } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { useAccountName, useAct, useCT, useFileSay } from './helpers'
import { PlatformGlyph, PostPicture } from './Media'
import { Countdown } from './parts'

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm'

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-2.5">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-primary-text"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/12 text-xs font-bold text-accent tabular-nums">{n}</span>{title}</h4>
      {children}
    </li>
  )
}

export function UploadCard({ row, me, metaOn, canUpdate, onChanged }: { row: UploadRow; me: string | null; metaOn: boolean; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const account = useAccountName()
  const say = useFileSay()
  const { busy, run } = useAct(onChanged)
  const c = row.content
  const holder = c.file.claimedBy
  const mine = holder !== null && holder._id === me
  const taken = holder !== null && !mine
  const folder = c.partner ? adminLibraryFolderPath('partner', c.partner._id) : null
  const link = 'inline-flex min-h-9 items-center gap-2 self-start rounded-xl border border-primary-text/12 px-3 text-sm font-medium text-primary-text hover:bg-primary-text/[0.05]'
  return (
    <article className="admin-glass-strong flex flex-col gap-5 p-4 sm:p-5" data-testid="upload-task">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <PostPicture post={c} className="h-20 w-16" />
        <div className="flex min-w-0 flex-1 basis-52 flex-col gap-1">
          <h3 className="text-base font-bold text-primary-text"><Link to={adminContentPath(c._id)} className="hover:text-accent hover:underline">{c.partner?.name ?? account(c.platform, c.authorHandle) ?? t('content.ownerUnknown')}</Link></h3>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-primary-text/75"><span className="inline-flex items-center gap-1.5"><PlatformGlyph platform={c.platform} size={14} /> {t(`content.format.${c.format}`)}</span><span aria-hidden>·</span><span>{c.task.label ?? t('content.noTask')}</span></p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-primary-text/65">{t('content.uploads.since', { d: date(row.since) })}{c.format === 'story' ? <Countdown hours={c.hoursLeft} /> : null}</p>
          {c.file.noFile || c.file.expectedAt ? <p className="text-sm text-support-warning">{say(c).text}</p> : null}
        </div>
        {canUpdate ? (
          <div className="flex flex-wrap items-center gap-2">
            {taken ? <span className="text-sm text-primary-text/80">{t('content.uploads.heldBy', { who: holder.name })}</span> : null}
            {mine ? <span className="flex items-center gap-1.5 text-sm font-semibold text-accent"><Hand size={15} aria-hidden /> {t('content.uploads.mine')}</span> : null}
            {mine ? <AdminButton size="sm" variant="ghost" loading={busy === 'claim'} onClick={() => void run('claim', () => releaseFile(c._id))}>{t('content.uploads.release')}</AdminButton> : null}
            {taken ? <AdminButton size="sm" variant="ghost" loading={busy === 'claim'} onClick={() => void run('claim', async () => { await releaseFile(c._id); await claimFile(c._id) })}>{t('content.uploads.takeOver')}</AdminButton> : null}
            {!holder ? <AdminButton size="sm" variant="secondary" loading={busy === 'claim'} onClick={() => void run('claim', () => claimFile(c._id))}><Hand size={15} aria-hidden /> {t('content.uploads.claim')}</AdminButton> : null}
          </div>
        ) : holder ? <span className="text-sm text-primary-text/80">{t('content.uploads.heldBy', { who: holder.name })}</span> : null}
      </header>

      <ol className="grid gap-5 border-t border-primary-text/[0.08] pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-7">
        <Step n={1} title={t(c.format === 'post' ? 'content.uploads.step1Post' : 'content.uploads.step1')}>
          {row.canFetch && metaOn && canUpdate ? <AdminButton size="sm" variant="secondary" className="self-start" loading={busy === 'fetch'} disabled={busy !== null} onClick={() => void run('fetch', () => fetchFile(c._id), t('content.toast.fileSaved'))}><CloudDownload size={16} aria-hidden /> {t('content.uploads.fetch')}</AdminButton> : null}
          {c.url ? <a href={c.url} target="_blank" rel="noreferrer" className={cn(link, focusRingClasses)}><ExternalLink size={15} aria-hidden /> {t('content.openPost')}</a> : null}
          {c.partner && canUpdate && c.format === 'reel' ? (
            c.file.askedAt ? <p className="text-xs leading-5 text-primary-text/70">{t('content.item.askedOn', { d: date(c.file.askedAt) })}</p>
              : <button type="button" disabled={busy !== null} onClick={() => void run('ask', () => askOriginal(c._id), t('content.toast.asked'))} className={cn('inline-flex items-center gap-2 self-start rounded-lg text-sm text-accent hover:underline disabled:opacity-60', focusRingClasses)}><MessageCircleQuestion size={15} aria-hidden /> {t('content.uploads.askPartner')}</button>
          ) : null}
        </Step>
        <Step n={2} title={t('content.uploads.step2')}>
          {canUpdate ? <DropBox id={c._id} free={!holder} onDone={onChanged} /> : <p className="text-sm text-primary-text/65">{t('content.uploads.readOnly')}</p>}
        </Step>
        <Step n={3} title={t('content.uploads.step3')}>
          <p className="text-sm leading-6 text-primary-text/80">{t('content.uploads.goesTo', { name: c.partner?.name ?? '—', task: c.task.label ?? t('content.noTask') })}</p>
          {folder ? <Link to={folder} className={cn('inline-flex items-center gap-2 self-start rounded-lg text-sm text-accent hover:underline', focusRingClasses)}><FolderOpen size={15} aria-hidden /> {t('content.uploads.openFolder')}</Link> : null}
          {canUpdate ? <button type="button" disabled={busy !== null} onClick={() => void run('skip', () => noFileNeeded(c._id), t('content.toast.saved'))} className={cn('self-start rounded-lg text-xs text-primary-text/65 hover:text-primary-text hover:underline disabled:opacity-60', focusRingClasses)}>{t('content.uploads.skip')}</button> : null}
        </Step>
      </ol>
    </article>
  )
}

/** Drop or choose. A video goes up in pieces and carries on while the team moves around; a picture is sent at once. */
function DropBox({ id, free, onDone }: { id: string; free: boolean; onDone: () => void }) {
  const { t, err } = useCT()
  const input = useRef<HTMLInputElement>(null)
  const uploads = useMediaUploads()
  const going = [...uploads].reverse().find((x) => 'content' in x.place && x.place.content === id && x.status !== 'done')
  const [pct, setPct] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function take(file: File | undefined) {
    if (!file) return
    const video = isVideoFile(file)
    setProblem(null)
    if (!video && !file.type.startsWith('image/')) return setProblem(t('content.upload.badType'))
    if (video && file.size > 1024 ** 3) return setProblem(t('content.upload.tooBigVideo'))
    if (!video && file.size > 15 * 1024 * 1024) return setProblem(t('content.upload.tooBigImage'))
    // Whoever uploads has the task, so nobody else starts on it.
    if (free) await claimFile(id).catch(() => undefined)
    if (video) {
      addUploads([file], { content: id })
      return
    }
    setPct(0)
    try {
      await uploadContentFile(id, file, setPct)
      onDone()
    } catch (error) {
      setProblem(err(error))
    } finally {
      setPct(null)
    }
  }
  const drop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    void take(event.dataTransfer.files[0])
  }
  const share = going ? (going.size ? going.sent / going.size : 0) : pct
  if (share !== null) {
    const stuck = going && ['failed', 'paused', 'needsFile'].includes(going.status)
    return (
      <div className="flex min-h-24 flex-col justify-center gap-2 rounded-2xl bg-accent/[0.07] px-4 py-3">
        <p className="flex items-center justify-between gap-3 text-sm text-primary-text"><span className="truncate" dir="auto">{going?.name ?? t('content.uploads.sending')}</span><b className="tabular-nums">{Math.round(share * 100)}%</b></p>
        <div role="progressbar" aria-label={t('content.uploads.sending')} aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-primary-text/10"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.round(share * 100)}%` }} /></div>
        {stuck ? (
          <p className="flex flex-wrap items-center gap-2 text-xs text-support-warning">{t(going.status === 'needsFile' ? 'content.uploads.pickAgain' : 'content.uploads.stopped')}{going.status !== 'needsFile' ? <AdminButton size="sm" variant="ghost" onClick={() => resumeUpload(going.key)}><RotateCcw size={13} aria-hidden /> {t('content.uploads.resume')}</AdminButton> : null}</p>
        ) : <p className="text-xs text-primary-text/65">{t('content.uploads.keepsGoing')}</p>}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <input ref={input} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-label={t('content.upload.choose')} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = '' }} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn('flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-3 text-center transition-colors', focusRingClasses, over ? 'border-accent bg-accent/10' : 'border-primary-text/18 hover:border-accent/60 hover:bg-accent/[0.05]')}
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-primary-text"><Upload size={16} className="text-accent" aria-hidden /> {t('content.uploads.drop')}</span>
        <span className="text-xs text-primary-text/65">{t('content.upload.limits')}</span>
      </button>
      {problem ? <p role="alert" className="text-sm text-support-error">{problem}</p> : null}
    </div>
  )
}

/** A file that went up today: where it is, and who did it. */
export function DoneRow({ row }: { row: UploadRow }) {
  const { t, date } = useCT()
  const c = row.content
  return (
    <li className="flex items-center gap-3 py-2.5">
      <PostPicture post={c} className="size-11" badge={false} />
      <span className="flex min-w-0 flex-1 flex-col text-sm">
        <b className="truncate font-semibold text-primary-text">{c.partner?.name ?? '—'}</b>
        <span className="truncate text-xs text-primary-text/70">{c.task.label ?? t('content.noTask')}</span>
      </span>
      <span className="flex items-center gap-1.5 text-xs text-primary-text/75"><CheckCircle2 size={14} aria-hidden className="text-support-success" />{t('content.uploads.uploadedBy', { who: `\u2068${row.uploadedBy ?? t('content.uploads.system')}\u2069`, t: `\u2068${date(row.uploadedAt, true)}\u2069` })}</span>
      {c.partner ? <Link to={adminLibraryFolderPath('partner', c.partner._id)} aria-label={t('content.uploads.openFolder')} className={cn('grid size-9 place-items-center rounded-lg text-accent hover:bg-accent/10', focusRingClasses)}><FolderOpen size={17} aria-hidden /></Link> : null}
    </li>
  )
}
