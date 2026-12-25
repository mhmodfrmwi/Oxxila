// The uploads to the media library, in a corner of every dashboard page until they finish.
import { AlertTriangle, CheckCircle2, ChevronDown, FileVideo, Pause, Play, RotateCcw, WifiOff, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import {
  LIBRARY_ACCEPT,
  cancelUpload,
  clearFinishedUploads,
  giveFile,
  pauseUpload,
  resumeUpload,
  useMediaUploads,
  type UploadItem,
} from '../../../lib/mediaUploads'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { sizeText } from './format'

const iconButton = cn('flex size-9 shrink-0 items-center justify-center rounded-lg text-secondary-text hover:bg-primary-text/[0.06] hover:text-primary-text', focusRingClasses)

export function UploadRow({ item }: { item: UploadItem }) {
  const { t } = useTranslation()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const percent = Math.floor((item.sent / item.size) * 100)
  const active = item.status === 'uploading' || item.status === 'waiting' || item.status === 'reconnecting'
  const minutes = item.speed > 0 ? Math.ceil((item.size - item.sent) / item.speed / 60) : null
  const Icon = item.status === 'done' ? (item.targetError ? AlertTriangle : CheckCircle2) : item.status === 'failed' ? AlertTriangle : item.status === 'reconnecting' ? WifiOff : FileVideo

  return (
    <li className="flex flex-col gap-1.5 px-4 py-3">
      <div className="flex items-center gap-2">
        <Icon
          size={16}
          aria-hidden
          className={cn(
            'shrink-0 text-secondary-text',
            item.status === 'done' && !item.targetError && 'text-support-success',
            (item.status === 'failed' || item.targetError) && 'text-support-error',
            item.status === 'reconnecting' && 'text-support-warning',
          )}
        />
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-primary-text" title={item.name}>
          <bdi>{item.name}</bdi>
        </p>
        {active ? (
          <button type="button" className={iconButton} onClick={() => pauseUpload(item.key)} aria-label={t('admin.media.uploads.pause', { name: item.name })}>
            <Pause size={15} aria-hidden />
          </button>
        ) : null}
        {item.status === 'paused' ? (
          <button type="button" className={iconButton} onClick={() => resumeUpload(item.key)} aria-label={t('admin.media.uploads.resume', { name: item.name })}>
            <Play size={15} aria-hidden />
          </button>
        ) : null}
        {item.status === 'failed' ? (
          <button type="button" className={iconButton} onClick={() => resumeUpload(item.key)} aria-label={t('admin.media.uploads.retry', { name: item.name })}>
            <RotateCcw size={15} aria-hidden />
          </button>
        ) : null}
        {item.status !== 'done' ? (
          <button type="button" className={iconButton} onClick={() => void cancelUpload(item.key)} aria-label={t('admin.media.uploads.cancel', { name: item.name })}>
            <X size={15} aria-hidden />
          </button>
        ) : null}
      </div>
      {item.status !== 'done' ? (
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={item.name}
          className="h-1.5 overflow-hidden rounded-full bg-primary-text/10"
        >
          <div className={cn('h-full rounded-full bg-accent', !active && 'opacity-50')} style={{ width: `${percent}%` }} />
        </div>
      ) : null}
      <p className={cn('text-xs leading-5 text-secondary-text', (item.status === 'failed' || item.targetError) && 'text-support-error')}>
        {item.status === 'done' ? (
          item.targetError ? (
            t('admin.media.uploads.doneNotAdded', { product: item.target?.productName, reason: item.targetError })
          ) : item.target ? (
            t('admin.media.uploads.doneOnProduct', { product: item.target.productName })
          ) : (
            t('admin.media.uploads.done')
          )
        ) : item.status === 'failed' ? (
          item.error || t('admin.media.uploads.failed')
        ) : (
          <>
            <bdi dir="ltr" className="tabular-nums">
              {percent}% · {sizeText(item.sent)} / {sizeText(item.size)}
            </bdi>
            {' · '}
            {item.status === 'uploading' && minutes ? t('admin.media.uploads.minutesLeft', { count: minutes }) : t(`admin.media.uploads.status.${item.status}`)}
          </>
        )}
      </p>
      {item.status === 'needsFile' ? (
        <>
          <input
            ref={input}
            type="file"
            accept={LIBRARY_ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file && !giveFile(item.key, file)) toast.error(t('admin.media.uploads.otherFile'), t('admin.media.uploads.otherFileHelp', { name: item.name }))
            }}
          />
          <AdminButton size="sm" variant="secondary" className="self-start" onClick={() => input.current?.click()}>
            {t('admin.media.uploads.pickAgain')}
          </AdminButton>
        </>
      ) : null}
    </li>
  )
}

export function UploadsPanel() {
  const { t } = useTranslation()
  const items = useMediaUploads()
  const [open, setOpen] = useState(true)
  if (!items.length) return null
  const left = items.filter((item) => item.status !== 'done')
  const total = left.reduce((sum, item) => sum + item.size, 0)
  const percent = total ? Math.floor((left.reduce((sum, item) => sum + item.sent, 0) / total) * 100) : 100

  return (
    <section
      aria-label={t('admin.media.uploads.title')}
      className="fixed inset-x-3 bottom-3 z-20 admin-glass-strong overflow-hidden rounded-2xl border border-primary-text/10 shadow-2xl sm:inset-x-auto sm:start-5 sm:bottom-5 sm:w-96 lg:start-[calc(var(--admin-sidebar-width)+1.25rem)]"
    >
      <div className="flex items-center gap-1 border-b border-primary-text/10 ps-4 pe-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn('flex min-h-12 flex-1 items-center gap-2 text-start text-sm font-semibold text-primary-text', focusRingClasses)}>
          {left.length ? t('admin.media.uploads.left', { count: left.length }) : t('admin.media.uploads.allDone')}
          {left.length ? <span className="text-xs font-normal text-secondary-text tabular-nums">{percent}%</span> : null}
          <ChevronDown size={16} aria-hidden className={cn('ms-auto text-secondary-text transition-transform', !open && 'rotate-180')} />
        </button>
        {left.length < items.length ? (
          <button type="button" className={iconButton} onClick={clearFinishedUploads} aria-label={t('admin.media.uploads.clear')}>
            <X size={16} aria-hidden />
          </button>
        ) : null}
      </div>
      {open ? (
        <ul className="max-h-[min(20rem,50dvh)] divide-y divide-primary-text/[0.08] overflow-y-auto">
          {items.map((item) => (
            <UploadRow key={item.key} item={item} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}
