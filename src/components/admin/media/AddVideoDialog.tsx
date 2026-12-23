// The one place a video is added to a product: from this device, or from everything already in the library.
import { Check, Search, UploadCloud } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { getMediaFiles } from '../../../api/admin/media'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import { VIDEO_ACCEPT } from '../../../lib/mediaUploads'
import type { MediaFile, MediaSource } from '../../../types/mediaLibrary'
import { focusRingClasses } from '../../ui/interactionStyles'
import { useApi } from '../partners/hub/hooks'
import { AdminButton } from '../ui/AdminButton'
import { AdminPagination } from '../ui/AdminPagination'
import { AdminTabs } from '../ui/AdminTabs'
import { adminInputClass } from '../ui/adminInputStyles'
import { Dialog } from '../ui/Dialog'
import { Skeleton } from '../ui/Skeleton'
import { lengthText } from './format'
import { FilePicture } from './VideoTile'

interface AddVideoDialogProps {
  /** The product, once it is saved: videos made for it come first. */
  product?: string
  /** Videos it already has. */
  taken: readonly string[]
  /** How many more fit. */
  room: number
  onClose: () => void
  onFiles: (files: File[]) => void
  onPick: (files: MediaFile[]) => void
}

export function AddVideoDialog({ product, taken, room, onClose, onFiles, onPick }: AddVideoDialogProps) {
  const { t } = useTranslation()
  const { can } = useAdminPermissions()
  const inputId = useId()
  const [source, setSource] = useState<'all' | MediaSource>('all')
  const [typed, setTyped] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<MediaFile[]>([])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKeyword(typed.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [typed])

  const wanted = source === 'all' ? undefined : source
  const list = useApi((signal) => getMediaFiles({ source: wanted, keyword, page, pick: true }, { signal }), [wanted, keyword, page])
  const suggested = useApi(
    async (signal) => (product ? getMediaFiles({ product, pick: true }, { signal }) : { success: true, message: '', data: undefined }),
    [product],
  )
  const first = !keyword && page === 1 ? (suggested.data?.files ?? [])
    .filter((file) => !wanted || file.source === wanted)
    // What can still be added comes before what is already there.
    .sort((a, b) => Number(taken.includes(a._id)) - Number(taken.includes(b._id))) : []
  const rest = (list.data?.files ?? []).filter((file) => !first.some((row) => row._id === file._id))

  const toggle = (file: MediaFile) => setPicked((previous) => (previous.some((row) => row._id === file._id) ? previous.filter((row) => row._id !== file._id) : [...previous, file]))
  const card = (file: MediaFile) => {
    const has = taken.includes(file._id)
    const at = picked.findIndex((row) => row._id === file._id)
    const chosen = at !== -1
    const label = file.partner?.name ?? file.name
    return (
      <li key={file._id}>
        <button
          type="button"
          disabled={has || (!chosen && picked.length >= room)}
          aria-pressed={chosen}
          onClick={() => toggle(file)}
          className={cn('flex w-full flex-col gap-1.5 rounded-xl border-2 p-1.5 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-55', chosen ? 'border-accent bg-accent/10' : 'border-transparent hover:border-primary-text/20', focusRingClasses)}
        >
          <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-lg bg-black">
            <FilePicture file={file} />
            {file.duration ? <span dir="ltr" className="absolute start-1.5 bottom-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[0.6875rem] text-white">{lengthText(file.duration)}</span> : null}
            {chosen ? <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-on-emphasis tabular-nums">{at + 1}</span> : null}
            {has ? (
              <span className="absolute inset-x-1.5 top-1.5 flex items-center justify-center gap-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[0.6875rem] whitespace-nowrap text-white">
                <Check size={11} aria-hidden className="shrink-0" />
                {t('admin.media.add.onProduct')}
              </span>
            ) : null}
          </span>
          <span className="block w-full truncate px-0.5 text-xs font-medium text-primary-text"><bdi>{label}</bdi></span>
          <span className="block w-full truncate px-0.5 text-[0.6875rem] text-secondary-text">{file.source === 'partners' ? (file.task ?? t('admin.media.source.partners')) : t('admin.media.source.store')}</span>
        </button>
      </li>
    )
  }
  const grid = 'grid grid-cols-3 gap-1.5 sm:grid-cols-5'

  return createPortal(
    <Dialog
      open
      size="xl"
      title={t('admin.media.add.title')}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton disabled={!picked.length} onClick={() => onPick(picked)}>{t('admin.media.add.confirm', { count: picked.length })}</AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <label htmlFor={inputId} className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-accent/50 bg-accent/[0.06] px-4 py-4 hover:bg-accent/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40">
          <input
            id={inputId}
            type="file"
            multiple
            accept={VIDEO_ACCEPT}
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ''
              if (files.length) onFiles(files)
            }}
          />
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><UploadCloud size={19} aria-hidden /></span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-primary-text">{t('admin.media.add.device')}</span>
            <span className="block text-xs leading-5 text-secondary-text">{t('admin.media.upload.types')}</span>
          </span>
        </label>

        <section className="flex flex-col gap-3" aria-label={t('admin.media.add.library')}>
          <h3 className="text-sm font-semibold text-primary-text">{t('admin.media.add.library')}</h3>
          <div className="relative">
            <Search size={15} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" />
            <input type="search" className={cn(adminInputClass, 'ps-9')} value={typed} maxLength={100} onChange={(event) => setTyped(event.target.value)} placeholder={t('admin.media.search')} aria-label={t('admin.media.search')} />
          </div>
          {can('partnerContent', 'read') ? (
            <AdminTabs<'all' | MediaSource>
              aria-label={t('admin.media.source.label')}
              value={source}
              onChange={(next) => {
                setSource(next)
                setPage(1)
              }}
              items={(['all', 'store', 'partners'] as const).map((value) => ({ value, label: t(`admin.media.source.${value}`) }))}
            />
          ) : null}

          {list.error ? (
            <p role="alert" className="py-8 text-center text-sm text-support-error">{list.error}</p>
          ) : !list.data || suggested.loading ? (
            <div className={grid} aria-busy>{[0, 1, 2, 3].map((key) => <Skeleton key={key} className="aspect-[3/4] rounded-xl" />)}</div>
          ) : (
            <>
              {first.length ? (
                <>
                  <h4 className="text-xs font-semibold text-accent">{t('admin.media.add.suggested')}</h4>
                  <ul className={grid}>{first.map(card)}</ul>
                  {rest.length ? <h4 className="text-xs font-semibold text-secondary-text">{t('admin.media.add.rest')}</h4> : null}
                </>
              ) : null}
              {rest.length ? <ul className={cn(grid, list.loading && 'opacity-60')}>{rest.map(card)}</ul> : null}
              {!first.length && !rest.length ? <p className="py-8 text-center text-sm text-secondary-text">{t(keyword ? 'admin.media.noMatch' : 'admin.media.add.empty')}</p> : null}
              {list.data.pages > 1 ? <AdminPagination page={page} totalPages={list.data.pages} onPageChange={setPage} loading={list.loading} /> : null}
            </>
          )}
        </section>
      </div>
    </Dialog>,
    document.querySelector('.admin-shell') ?? document.body,
  )
}
