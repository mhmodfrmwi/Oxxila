// Videos of the product, under its main card. Nothing but the pictures loads until one is played.
import { Play } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { API_BASE_URL } from '../../config/api'
import { cn } from '../../lib/cn'
import type { ApiProductVideo } from '../../types/catalog'
import { focusRingClasses } from '../ui/interactionStyles'

function ProductVideo({ video, productName, playing, onPlay }: { video: ApiProductVideo; productName: string; playing: boolean; onPlay: () => void }) {
  const { t, i18n } = useTranslation()
  const [failed, setFailed] = useState(false)
  const arabic = i18n.language.startsWith('ar')
  const title = (arabic ? video.titleAr || video.titleEn : video.titleEn || video.titleAr).trim()
  const label = title || productName
  const src = `${API_BASE_URL}${video.url}`
  const poster = video.poster ? `${API_BASE_URL}${video.poster}` : undefined
  return (
    <li className="w-[62vw] max-w-64 shrink-0 snap-start sm:w-60">
      <div className="relative aspect-[9/16] overflow-hidden rounded-3xl bg-black">
        {playing ? (
          <video src={src} poster={poster} controls autoPlay playsInline aria-label={label} onError={() => setFailed(true)} className="size-full object-contain" />
        ) : (
          <button type="button" onClick={onPlay} aria-label={t('productDetail.videos.play', { title: label })} className={cn('group absolute inset-0 size-full rounded-3xl', focusRingClasses)}>
            {poster ? (
              <img src={poster} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            ) : (
              <video src={`${src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden className="pointer-events-none size-full object-cover" />
            )}
            <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white/90 text-black shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none">
              <Play size={22} aria-hidden fill="currentColor" className="ms-0.5 rtl:ms-0 rtl:me-0.5" />
            </span>
          </button>
        )}
        {failed ? <p role="alert" className="absolute inset-x-3 top-3 rounded-xl bg-black/80 px-3 py-2 text-center text-xs leading-5 text-white">{t('productDetail.videos.failed')}</p> : null}
      </div>
      <p className="mt-3 text-xs text-secondary-text">{t(`productDetail.videos.${video.kind}`)}</p>
      {title ? <p className="mt-0.5 line-clamp-2 text-sm font-medium leading-6 text-primary-text">{title}</p> : null}
    </li>
  )
}

export function ProductVideosSection({ videos, productName }: { videos: readonly ApiProductVideo[]; productName: string }) {
  const { t } = useTranslation()
  // One at a time: starting a video puts the last one back to its picture.
  const [playing, setPlaying] = useState<string | null>(null)
  if (!videos.length) return null
  return (
    <section aria-labelledby="product-videos-title" className="pt-10 sm:pt-14">
      <h2 id="product-videos-title" className="text-2xl font-semibold text-primary-text sm:text-3xl">{t('productDetail.videos.title')}</h2>
      <p className="mt-2 text-sm text-secondary-text">{t('productDetail.videos.subtitle')}</p>
      <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3 sm:gap-5">
        {videos.map((video) => (
          <ProductVideo key={video._id} video={video} productName={productName} playing={playing === video._id} onPlay={() => setPlaying(video._id)} />
        ))}
      </ul>
    </section>
  )
}
