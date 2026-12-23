// The product's videos, right under its photos, in the order shoppers see. Every change saves itself.
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Eye, EyeOff, GripVertical, Loader2, Pencil, Plus, X } from 'lucide-react'
import { Reorder, useDragControls } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { addProductVideo, getAdminProductVideos, saveProductVideos } from '../../../api/admin/media'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import { addProductUploads, onUploadDone, useMediaUploads } from '../../../lib/mediaUploads'
import type { ApiProduct } from '../../../types/catalog'
import type { AdminProductVideo, MediaFile, ProductVideoKind } from '../../../types/mediaLibrary'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AddVideoDialog } from '../media/AddVideoDialog'
import { UploadRow } from '../media/UploadsPanel'
import { FilePicture, VideoPlayerDialog, VideoTile } from '../media/VideoTile'
import { AdminButton } from '../ui/AdminButton'
import { BilingualFields } from '../website-content/ContentFields'
import { type QueuedVideo, queueFiles, queueLibrary } from './queuedVideos'

const MAX_VIDEOS = 12
const cardClass = 'flex w-36 shrink-0 flex-col gap-1.5'
const smallButton = cn('grid size-8 place-items-center rounded-lg text-secondary-text hover:bg-primary-text/[0.08] hover:text-primary-text disabled:pointer-events-none disabled:opacity-30', focusRingClasses)
const overlayButton = cn('grid size-7 place-items-center rounded-full bg-black/65 text-white hover:bg-black/85', focusRingClasses)

/** The section around the cards: its title, and a place to drop files. */
function Shell({ status, room, focus, onFiles, children }: { status?: ReactNode; room: number; focus?: boolean; onFiles: (files: File[]) => void; children: ReactNode }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLElement>(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    if (focus) ref.current?.scrollIntoView({ block: 'start' })
  }, [focus])
  return (
    <section
      ref={ref}
      aria-label={t('admin.products.formula.videos.heading')}
      onDragOver={(event) => {
        if (room < 1 || !event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return
        event.preventDefault()
        setOver(false)
        if (room > 0) onFiles(Array.from(event.dataTransfer.files))
      }}
      className={cn('flex scroll-mt-4 flex-col gap-3 rounded-2xl', over && 'outline-2 outline-offset-8 outline-dashed outline-accent')}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="admin-label text-[0.6875rem] text-primary-text/45">{t('admin.products.formula.videos.heading')}</h3>
        <span role="status" className="flex items-center gap-1 text-xs text-secondary-text">{status}</span>
      </div>
      {children}
      <p className="text-xs leading-5 text-secondary-text">{t('admin.products.formula.videos.help')}</p>
    </section>
  )
}

/** `alone`: nothing is there yet, so it takes the whole row. */
function AddCard({ room, alone, onClick }: { room: number; alone: boolean; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <li className={alone ? 'w-full' : cardClass}>
      <button
        type="button"
        disabled={room < 1}
        onClick={onClick}
        className={cn(alone ? 'min-h-28' : 'aspect-[3/4]', 'flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-accent/50 bg-accent/[0.06] px-2 text-center text-sm font-semibold text-accent hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50', focusRingClasses)}
      >
        <Plus size={20} aria-hidden />
        {room < 1 ? t('admin.products.formula.videos.full', { count: MAX_VIDEOS }) : t('admin.products.formula.videos.add')}
      </button>
    </li>
  )
}

function KindButton({ kind, name, onChange }: { kind: ProductVideoKind; name: string; onChange: (kind: ProductVideoKind) => void }) {
  const { t } = useTranslation()
  const label = t(`admin.media.kind.${kind}Short`)
  return (
    <button
      type="button"
      onClick={() => onChange(kind === 'ugc' ? 'promo' : 'ugc')}
      aria-label={t('admin.media.kind.switch', { name, kind: label })}
      title={t('admin.media.kind.switchHint')}
      className={cn('min-h-8 rounded-full px-2 text-xs font-semibold transition-colors', kind === 'ugc' ? 'bg-accent/12 text-accent hover:bg-accent/20' : 'bg-support-info/15 text-support-info hover:bg-support-info/25', focusRingClasses)}
    >
      {label}
    </button>
  )
}

interface VideoCardProps {
  video: AdminProductVideo
  first: boolean
  last: boolean
  naming: boolean
  onPlay: () => void
  onChange: (patch: Partial<AdminProductVideo>) => void
  onMove: (by: -1 | 1) => void
  onDrop: () => void
  onName: () => void
  onRemove: () => void
}

function VideoCard({ video, first, last, naming, onPlay, onChange, onMove, onDrop, onName, onRemove }: VideoCardProps) {
  const { t } = useTranslation()
  const controls = useDragControls()
  const name = video.name
  return (
    <Reorder.Item as="li" value={video} dragListener={false} dragControls={controls} onDragEnd={onDrop} className={cn(cardClass, 'relative')}>
      <div className="relative">
        <VideoTile video={video} onPlay={onPlay} className={cn('aspect-[3/4]', !video.isVisible && 'opacity-45')} />
        <span aria-hidden title={t('admin.products.formula.videos.drag')} onPointerDown={(event) => controls.start(event)} className={cn(overlayButton, 'absolute start-1.5 top-1.5 cursor-grab touch-none')}>
          <GripVertical size={14} />
        </span>
        <button type="button" onClick={onRemove} aria-label={t('admin.products.formula.videos.remove', { name })} className={cn(overlayButton, 'absolute end-1.5 top-1.5')}>
          <X size={14} aria-hidden />
        </button>
        {!video.isVisible ? <span className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">{t('admin.products.formula.videos.hidden')}</span> : null}
        {video.hevc ? <AlertTriangle size={16} aria-label={t('admin.media.hevc')} className="absolute end-2 bottom-2.5 text-support-warning" /> : null}
      </div>
      <KindButton kind={video.kind} name={name} onChange={(kind) => onChange({ kind })} />
      <div className="flex justify-between">
        <button type="button" className={smallButton} disabled={first} onClick={() => onMove(-1)} aria-label={t('admin.products.formula.videos.earlier', { name })}><ChevronLeft size={16} aria-hidden className="rtl:rotate-180" /></button>
        <button type="button" className={smallButton} aria-pressed={!video.isVisible} onClick={() => onChange({ isVisible: !video.isVisible })} aria-label={t(video.isVisible ? 'admin.products.formula.videos.hide' : 'admin.products.formula.videos.show', { name })}>
          {video.isVisible ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}
        </button>
        <button type="button" className={cn(smallButton, naming && 'bg-accent/12 text-accent')} aria-expanded={naming} onClick={onName} aria-label={t('admin.products.formula.videos.nameIt', { name })}><Pencil size={14} aria-hidden /></button>
        <button type="button" className={smallButton} disabled={last} onClick={() => onMove(1)} aria-label={t('admin.products.formula.videos.later', { name })}><ChevronRight size={16} aria-hidden className="rtl:rotate-180" /></button>
      </div>
    </Reorder.Item>
  )
}

const toInput = ({ file, kind, titleAr, titleEn, isVisible }: AdminProductVideo) => ({ file, kind, titleAr: titleAr.trim(), titleEn: titleEn.trim(), isVisible })
const snapshot = (videos: readonly AdminProductVideo[]) => JSON.stringify(videos.map(toInput))
const fromLibrary = ({ _id, name, url, poster, duration, hevc }: MediaFile): AdminProductVideo => ({ file: _id, kind: 'ugc', titleAr: '', titleEn: '', isVisible: true, name, url, poster, duration, hevc })

interface ProductVideosStripProps {
  product: ApiProduct
  /** Bring the section into view, when the team came for the videos. */
  focus?: boolean
  /** The saved list changed. */
  onSaved: () => void
  /** A dialog of this section is open: Escape is its own then. */
  onDialogChange: (open: boolean) => void
}

/** Videos of a product that exists. Mount fresh for each product (use a key). */
export function ProductVideosStrip({ product, focus, onSaved, onDialogChange }: ProductVideosStripProps) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [videos, setVideos] = useState<AdminProductVideo[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState<'saving' | 'saved' | null>(null)
  const [adding, setAdding] = useState(false)
  const [playing, setPlaying] = useState<AdminProductVideo | null>(null)
  const [naming, setNaming] = useState<string | null>(null)
  const uploads = useMediaUploads().filter((item) => item.target?.product === product._id && (item.status !== 'done' || item.targetError))
  const id = product._id
  const name = catalogDisplayName(product, i18n.language, 'product')

  /** What is on screen, what the server has, and the calls to it, one after the other. */
  const latest = useRef<AdminProductVideo[]>([])
  const stored = useRef('[]')
  const calls = useRef<Promise<void>>(Promise.resolve())

  function show(next: AdminProductVideo[]) {
    latest.current = next
    setVideos(next)
  }
  function take(next: AdminProductVideo[]) {
    stored.current = snapshot(next)
    show(next)
  }
  const complain = (error: unknown) => toast.error(t('admin.media.saveFailed'), error instanceof Error ? error.message : undefined)
  const inTurn = (job: () => Promise<void>) => {
    calls.current = calls.current.then(job).catch(complain)
  }
  const load = async () => take((await getAdminProductVideos(id)).data ?? [])

  function save() {
    inTurn(async () => {
      const sent = latest.current
      if (snapshot(sent) === stored.current) return
      setStatus('saving')
      try {
        const { data = [] } = await saveProductVideos(id, sent.map(toInput))
        stored.current = snapshot(data)
        // Kept as it is on screen when it changed again meanwhile; the next call sends that.
        if (latest.current === sent) show(data)
        setStatus('saved')
        onSaved()
      } catch (error) {
        setStatus(null)
        complain(error)
        await load()
      }
    })
  }
  function change(next: AdminProductVideo[]) {
    show(next)
    save()
  }

  const start = () => {
    setFailed(false)
    load().catch(() => setFailed(true))
  }
  // Text still being typed when the drawer closes is saved too.
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })
  useEffect(() => {
    start()
    return () => saveRef.current()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per product: the section is mounted fresh for each
  }, [id])

  // An upload that finished is on the product already; one lost to a save sent at the same moment is put back.
  const joinRef = useRef<(file: string) => void>(() => undefined)
  useEffect(() => {
    joinRef.current = (file) =>
      inTurn(async () => {
        let { data = [] } = await getAdminProductVideos(id)
        if (!data.some((video) => video.file === file)) data = (await addProductVideo(id, file)).data ?? data
        const known = new Set(latest.current.map((video) => video.file))
        stored.current = snapshot(data)
        show([...latest.current, ...data.filter((video) => !known.has(video.file))])
        onSaved()
      })
  })
  useEffect(
    () =>
      onUploadDone((item) => {
        if (item.target?.product === id && item.result && !item.targetError) joinRef.current(item.result._id)
      }),
    [id],
  )
  const dialog = adding || playing !== null
  useEffect(() => onDialogChange(dialog), [dialog, onDialogChange])

  if (failed) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 text-sm text-support-error">
        {t('admin.products.formula.videos.loadFailed')}
        <AdminButton size="sm" variant="secondary" onClick={start}>{t('admin.media.retry')}</AdminButton>
      </div>
    )
  }

  const list = videos ?? []
  const room = videos ? MAX_VIDEOS - list.length - uploads.filter((item) => item.status !== 'done').length : 0

  async function upload(files: File[]) {
    setAdding(false)
    if (files.length > room) toast.error(t('admin.products.formula.videos.full', { count: MAX_VIDEOS }))
    try {
      const refused = await addProductUploads(files.slice(0, room), { product: id, productName: name, kind: 'ugc' })
      if (refused.length) toast.error(t('admin.media.upload.notVideos'), refused.join('، '))
    } catch (error) {
      toast.error(t('admin.media.upload.startFailed'), error instanceof Error ? error.message : undefined)
    }
  }
  function remove(index: number) {
    const video = list[index]
    change(latest.current.filter((row) => row.file !== video.file))
    toast.toast({
      title: t('admin.products.formula.videos.removed'),
      durationMs: 8000,
      action: {
        label: t('admin.products.formula.videos.undo'),
        // From what the server has now: the drawer may be closed by then.
        onClick: () =>
          inTurn(async () => {
            const { data = [] } = await getAdminProductVideos(id)
            if (data.some((row) => row.file === video.file)) return
            const next = [...data]
            next.splice(index, 0, video)
            take((await saveProductVideos(id, next.map(toInput))).data ?? next)
            onSaved()
          }),
      },
    })
  }
  /** From the newest list, not the one drawn: two quick presses must both count. */
  const edit = (file: string, patch: Partial<AdminProductVideo>) => latest.current.map((video) => (video.file === file ? { ...video, ...patch } : video))
  const named = list.find((video) => video.file === naming)

  return (
    <>
      <Shell
        focus={focus}
        room={room}
        onFiles={(files) => void upload(files)}
        status={
          status === 'saving' ? <><Loader2 size={12} aria-hidden className="animate-spin" />{t('admin.products.formula.videos.saving')}</>
          : status === 'saved' ? <><Check size={12} aria-hidden className="text-support-success" />{t('admin.products.formula.videos.saved')}</>
          : null
        }
      >
        {!videos ? (
          <Loader2 size={18} className="my-8 animate-spin self-center text-secondary-text" aria-label={t('admin.media.loading')} />
        ) : (
          <Reorder.Group as="ol" axis="x" layoutScroll values={list} onReorder={show} className="admin-table-scroll flex gap-3 overflow-x-auto pb-2">
            {list.map((video, index) => (
              <VideoCard
                key={video.file}
                video={video}
                first={index === 0}
                last={index === list.length - 1}
                naming={naming === video.file}
                onPlay={() => setPlaying(video)}
                onChange={(patch) => change(edit(video.file, patch))}
                onDrop={save}
                onMove={(by) => {
                  const next = [...list]
                  next.splice(index + by, 0, ...next.splice(index, 1))
                  change(next)
                }}
                onName={() => setNaming(naming === video.file ? null : video.file)}
                onRemove={() => remove(index)}
              />
            ))}
            <AddCard room={room} alone={!list.length} onClick={() => setAdding(true)} />
          </Reorder.Group>
        )}

        {named ? (
          <div
            className="rounded-xl border border-primary-text/10 p-3"
            onBlur={save}
            onKeyDown={(event) => {
              // Enter here would save the whole product.
              if (event.key !== 'Enter') return
              event.preventDefault()
              save()
              setNaming(null)
            }}
          >
            <BilingualFields
              label={t('admin.products.formula.videos.title')}
              help={t('admin.products.formula.videos.titleHelp')}
              ar={named.titleAr}
              en={named.titleEn}
              onArChange={(titleAr) => show(edit(named.file, { titleAr }))}
              onEnChange={(titleEn) => show(edit(named.file, { titleEn }))}
              maxLength={120}
            />
          </div>
        ) : null}
        {list.some((video) => video.hevc) ? <p className="flex items-start gap-1.5 text-xs leading-5 text-support-warning"><AlertTriangle size={13} aria-hidden className="mt-1 shrink-0" />{t('admin.media.hevc')}</p> : null}
        {uploads.length ? <ul className="divide-y divide-primary-text/[0.08] rounded-xl border border-primary-text/10">{uploads.map((item) => <UploadRow key={item.key} item={item} />)}</ul> : null}
      </Shell>

      {adding ? (
        <AddVideoDialog
          product={id}
          taken={list.map((video) => video.file)}
          room={room}
          onClose={() => setAdding(false)}
          onFiles={(files) => void upload(files)}
          onPick={(files) => {
            setAdding(false)
            change([...latest.current, ...files.map(fromLibrary)])
          }}
        />
      ) : null}
      {playing ? <VideoPlayerDialog video={playing} onClose={() => setPlaying(null)} /> : null}
    </>
  )
}

/** Videos chosen for a product that is not saved yet: they go on it as soon as it is. */
export function QueuedVideosStrip({ queue, onChange, onDialogChange }: { queue: QueuedVideo[]; onChange: (queue: QueuedVideo[]) => void; onDialogChange: (open: boolean) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const room = MAX_VIDEOS - queue.length
  useEffect(() => onDialogChange(adding), [adding, onDialogChange])

  function addFiles(files: File[]) {
    setAdding(false)
    const { added, refused } = queueFiles(files.slice(0, room))
    if (refused.length) toast.error(t('admin.media.upload.notVideos'), refused.join('، '))
    onChange([...queue, ...added])
  }
  return (
    <>
      <Shell room={room} onFiles={addFiles} status={queue.length ? t('admin.products.formula.videos.afterSave') : null}>
        <ol className="admin-table-scroll flex gap-3 overflow-x-auto pb-2">
          {queue.map((video) => (
            <li key={video.key} className={cardClass}>
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-black">
                {video.media ? <FilePicture file={video.media} /> : <video src={`${video.preview}#t=0.1`} preload="metadata" muted playsInline aria-hidden className="size-full object-cover" />}
                <button type="button" onClick={() => onChange(queue.filter((row) => row !== video))} aria-label={t('admin.products.formula.videos.remove', { name: video.name })} className={cn(overlayButton, 'absolute end-1.5 top-1.5')}>
                  <X size={14} aria-hidden />
                </button>
              </div>
              <KindButton kind={video.kind} name={video.name} onChange={(kind) => onChange(queue.map((row) => (row === video ? { ...row, kind } : row)))} />
            </li>
          ))}
          <AddCard room={room} alone={!queue.length} onClick={() => setAdding(true)} />
        </ol>
      </Shell>
      {adding ? (
        <AddVideoDialog
          taken={queue.flatMap((video) => video.media?._id ?? [])}
          room={room}
          onClose={() => setAdding(false)}
          onFiles={addFiles}
          onPick={(files) => {
            setAdding(false)
            onChange([...queue, ...queueLibrary(files)])
          }}
        />
      ) : null}
    </>
  )
}
