// Pictures and videos of a post: the small one in lists, and the big one beside a decision.
import { ImageOff, Link2, ZoomIn } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { mediaUrl } from '../../../../api/admin/media'
import { cn } from '../../../../lib/cn'
import type { ContentPlatform, FileRef } from '../../../../types/partnerContentAdmin'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../../../partners/account/parts'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { FilePicture } from '../../media/VideoTile'
import { ImageLightbox } from '../../ui/ImageLightbox'
import { isVideo, useCT } from './helpers'

export function PlatformGlyph({ platform, size = 16 }: { platform: ContentPlatform; size?: number }) {
  if (platform === 'instagram') return <InstagramIcon size={size} />
  if (platform === 'facebook') return <FacebookIcon size={size} />
  if (platform === 'tiktok') return <TikTokIcon size={size} />
  return <Link2 size={size} aria-hidden />
}

interface Pictured {
  platform: ContentPlatform
  postShot?: FileRef | null
  storyFile?: FileRef | null
  statShots?: FileRef[]
  file?: { mediaFile: FileRef | null }
}

/** What stands for a post in a list: its still, else the video's first frame, else the sign of the platform. */
export function PostPicture({ post, className, badge = true }: { post: Pictured; className?: string; badge?: boolean }) {
  const file = post.postShot ?? post.file?.mediaFile ?? post.storyFile ?? null
  return (
    <span className={cn('relative block shrink-0 overflow-hidden rounded-xl bg-primary-text/[0.06]', className)}>
      {file ? <FilePicture file={{ url: file.watch, poster: file.poster, mime: file.mime }} /> : <span className="absolute inset-0 grid place-items-center text-primary-text/45"><PlatformGlyph platform={post.platform} size={22} /></span>}
      {badge && file ? <span className="absolute bottom-1 start-1 grid size-5 place-items-center rounded-md bg-black/55 text-white"><PlatformGlyph platform={post.platform} size={12} /></span> : null}
    </span>
  )
}

export interface StageItem {
  key: string
  label: string
  file: FileRef
}

/** One file big, the others under it. A picture opens larger. */
export function MediaStage({ items, empty, className }: { items: StageItem[]; empty?: ReactNode; className?: string }) {
  const { t } = useCT()
  const [at, setAt] = useState(items[0]?.key ?? '')
  const [zoom, setZoom] = useState<number | null>(null)
  const now = items.find((x) => x.key === at) ?? items[0]
  const pictures = items.filter((x) => !isVideo(x.file.mime))
  if (!now) {
    return (
      <div className={cn('flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-primary-text/15 px-6 text-center text-sm text-primary-text/65', className)}>
        <ImageOff size={24} aria-hidden />
        <p>{t('content.stage.empty')}</p>
        {empty}
      </div>
    )
  }
  return (
    <div className={cn('flex min-w-0 flex-col gap-2.5', className)}>
      <div className="relative flex h-[min(58dvh,520px)] items-center justify-center overflow-hidden rounded-2xl bg-primary-text/[0.05]">
        {isVideo(now.file.mime) ? (
          <video key={now.key} src={mediaUrl(now.file.watch)} poster={now.file.poster ? mediaUrl(now.file.poster) : undefined} controls playsInline preload="metadata" className="size-full object-contain" aria-label={now.label} />
        ) : (
          <button type="button" onClick={() => setZoom(pictures.findIndex((x) => x.key === now.key))} className={cn('group relative size-full cursor-zoom-in', focusRingClasses)} aria-label={t('content.stage.zoom', { what: now.label })}>
            <img src={mediaUrl(now.file.watch)} alt={now.label} className="size-full object-contain" />
            <span className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-black/50 text-white opacity-80 transition-opacity group-hover:opacity-100"><ZoomIn size={17} aria-hidden /></span>
          </button>
        )}
      </div>
      {items.length > 1 ? (
        <div role="group" aria-label={t('content.stage.files')} className="flex gap-2 overflow-x-auto pb-1">
          {items.map((x) => (
            <button key={x.key} type="button" aria-pressed={x.key === now.key} onClick={() => setAt(x.key)} className={cn('flex w-[76px] shrink-0 flex-col gap-1 rounded-xl p-1 text-xs', focusRingClasses, x.key === now.key ? 'bg-accent/12 font-semibold text-accent' : 'text-primary-text/70 hover:bg-primary-text/[0.05]')}>
              <span className="relative block h-16 overflow-hidden rounded-lg bg-primary-text/[0.06]"><FilePicture file={{ url: x.file.watch, poster: x.file.poster, mime: x.file.mime }} /></span>
              <span className="truncate text-center">{x.label}</span>
            </button>
          ))}
        </div>
      ) : null}
      {now.file.hevc ? <p className="text-xs text-primary-text/65">{t('content.stage.hevc')}</p> : null}
      <ImageLightbox open={zoom !== null} images={pictures.map((x) => ({ src: mediaUrl(x.file.watch), alt: x.label }))} index={zoom ?? 0} onClose={() => setZoom(null)} onIndexChange={setZoom} />
    </div>
  )
}
