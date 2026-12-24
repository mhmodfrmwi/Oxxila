import { Film, Play } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { mediaUrl } from '../../../api/admin/media'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Dialog } from '../ui/Dialog'
import { lengthText } from './format'

export interface TileVideo {
  name: string
  url: string
  poster: string | null
  duration: number | null
  mime?: string
}

/** The still picture of a library file. Partner videos have none saved, so their own first frame stands in. */
export function FilePicture({ file, className }: { file: Pick<TileVideo, 'url' | 'poster' | 'mime'>; className?: string }) {
  const [failed, setFailed] = useState(false)
  const look = cn('size-full object-cover', className)
  if (failed) return <Film size={26} aria-hidden className="absolute inset-0 m-auto text-secondary-text" />
  const picture = file.poster ?? (file.mime?.startsWith('image/') ? file.url : null)
  if (picture) return <img src={mediaUrl(picture)} alt="" loading="lazy" className={look} onError={() => setFailed(true)} />
  return <video src={`${mediaUrl(file.url)}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden className={cn(look, 'pointer-events-none')} onError={() => setFailed(true)} />
}

/** Plays a video large, over the page. Rendered on the shell: a drawer would otherwise hold it inside its own edges. */
export function VideoPlayerDialog({ video, onClose }: { video: TileVideo; onClose: () => void }) {
  return createPortal(
    <Dialog open size="lg" title={video.name} onClose={onClose}>
      <video src={mediaUrl(video.url)} poster={video.poster ? mediaUrl(video.poster) : undefined} controls autoPlay playsInline className="mx-auto max-h-[70dvh] w-full rounded-xl bg-black object-contain" aria-label={video.name} />
    </Dialog>,
    document.querySelector('.admin-shell') ?? document.body,
  )
}

/** A video's picture; a click plays it. */
export function VideoTile({ video, className, onPlay }: { video: TileVideo; className?: string; onPlay: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={onPlay} className={cn('group relative block w-full overflow-hidden rounded-xl bg-black', focusRingClasses, className)} aria-label={t('admin.media.play', { name: video.name })}>
      <FilePicture file={video} />
      <span className="absolute start-2 bottom-2 flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-xs text-white">
        <Play size={11} aria-hidden fill="currentColor" />
        {video.duration ? <span dir="ltr">{lengthText(video.duration)}</span> : null}
      </span>
    </button>
  )
}
