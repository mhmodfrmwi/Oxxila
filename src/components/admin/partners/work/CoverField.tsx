// The cover of a campaign or a batch: a ready picture, one from the media library, or a new one from this device.
import { Check, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { createMediaFolder, getMediaFiles, pictureAddress } from '../../../../api/admin/media'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import { PICTURE_ACCEPT, addUploads, isPictureFile, onUploadDone, useMediaUploads } from '../../../../lib/mediaUploads'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { AdminPagination } from '../../ui/AdminPagination'
import { Dialog } from '../../ui/Dialog'
import { Skeleton } from '../../ui/Skeleton'
import { useApi } from '../hub/hooks'
import { COVERS_FOLDER, READY_COVERS } from './covers'
import { useWork } from './helpers'

export function CoverField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const { t } = useWork()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-primary-text">{t('work.cover.label')}</span>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setOpen(true)} aria-label={t(value ? 'work.cover.change' : 'work.cover.pick')} className={cn('flex aspect-[2/1] w-full max-w-64 items-center justify-center overflow-hidden rounded-xl border border-primary-text/15 bg-surface-muted text-primary-text/50 hover:border-accent/50', !value && 'border-dashed', focusRingClasses)}>
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus size={26} aria-hidden />}
        </button>
        <div className="flex min-w-48 flex-1 flex-col items-start gap-2">
          <p className="text-sm leading-6 text-primary-text/70">{t('work.cover.help')}</p>
          <div className="flex flex-wrap gap-2">
            <AdminButton size="sm" variant="secondary" onClick={() => setOpen(true)}><ImagePlus size={14} aria-hidden /> {t(value ? 'work.cover.change' : 'work.cover.pick')}</AdminButton>
            {value && <AdminButton size="sm" variant="ghost" onClick={() => onChange('')}><Trash2 size={14} aria-hidden /> {t('work.cover.remove')}</AdminButton>}
          </div>
        </div>
      </div>
      {open && <CoverDialog value={value} onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false) }} />}
    </div>
  )
}

function Choice({ url, label, on, onPick }: { url: string; label: string; on: boolean; onPick: () => void }) {
  return (
    <li className="min-w-0">
      <button type="button" onClick={onPick} aria-pressed={on} aria-label={label} title={label} className={cn('relative block aspect-[2/1] w-full overflow-hidden rounded-xl bg-surface-muted ring-offset-2 ring-offset-card transition-shadow hover:ring-2 hover:ring-accent/40', on && 'ring-2 ring-accent', focusRingClasses)}>
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
        {on && <span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-accent text-on-emphasis"><Check size={14} strokeWidth={3} aria-hidden /></span>}
      </button>
    </li>
  )
}

const grid = 'grid grid-cols-2 gap-3 sm:grid-cols-3'

function CoverDialog({ value, onClose, onPick }: { value: string; onClose: () => void; onPick: (url: string) => void }) {
  const { t } = useWork()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const seesLibrary = can('products', 'read')
  const [page, setPage] = useState(1)
  /** The folder a picture is on its way to, and its name. */
  const [sending, setSending] = useState<{ folder: string; name: string } | null>(null)
  const uploads = useMediaUploads()
  const library = useApi(async (signal) => (seesLibrary ? getMediaFiles({ source: 'store', type: 'picture', page }, { signal }) : { success: true, message: '', data: undefined }), [page, seesLibrary])
  const mine = sending && uploads.find((item) => 'folder' in item.place && item.place.folder === sending.folder && item.name === sending.name && item.status !== 'done')
  const failed = mine?.status === 'failed'

  useEffect(() =>
    onUploadDone((item) => {
      if (sending && item.result && item.name === sending.name && 'folder' in item.place && item.place.folder === sending.folder) onPick(pictureAddress(item.result._id))
    }),
  )

  async function send(file: File | undefined) {
    if (!file) return
    if (!isPictureFile(file)) return toast.error(t('work.cover.notPicture'), t('work.cover.types'))
    try {
      const { data } = await createMediaFolder(COVERS_FOLDER)
      setSending({ folder: data!._id, name: file.name })
      addUploads([file], { folder: data!._id })
    } catch (error) {
      toast.error(t('work.cover.failed'), error instanceof Error ? error.message : undefined)
    }
  }

  const files = library.data?.files ?? []
  return createPortal(
    <Dialog open size="lg" title={t('work.cover.title')} description={t('work.cover.titleHelp')} onClose={onClose}>
      <div className="flex flex-col gap-6">
        {can('products', 'update') && (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); void send(e.dataTransfer.files[0]) }}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-primary-text/20 bg-primary-text/[0.03] px-4 py-4 hover:border-accent/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
          >
            <input type="file" accept={PICTURE_ACCEPT} className="sr-only" disabled={Boolean(mine) && !failed} onChange={(e) => { void send(e.target.files?.[0]); e.target.value = '' }} />
            {mine && !failed ? <Loader2 size={22} aria-hidden className="shrink-0 animate-spin text-accent" /> : <UploadCloud size={22} aria-hidden className="shrink-0 text-accent" />}
            <span className="min-w-0">
              <span className="block text-sm font-medium text-primary-text">{t(mine && !failed ? 'work.cover.sending' : 'work.cover.upload')}</span>
              <span className={cn('block text-xs', failed ? 'text-support-error' : 'text-secondary-text')} role={failed ? 'alert' : undefined}>{failed ? mine.error || t('work.cover.failed') : t('work.cover.types')}</span>
            </span>
          </label>
        )}
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-primary-text">{t('work.cover.ready')}</h3>
          <ul className={grid}>
            {READY_COVERS.map(({ key, url }) => <Choice key={key} url={url} label={t(`work.cover.names.${key}`)} on={value === url} onPick={() => onPick(url)} />)}
          </ul>
        </section>
        {seesLibrary && (
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-primary-text">{t('work.cover.library')}</h3>
            {library.error ? (
              <p className="text-sm text-support-error">{library.error} <button type="button" className="underline" onClick={library.reload}>{t('actions.retry')}</button></p>
            ) : !library.data ? (
              <div className={grid} aria-busy>{[0, 1, 2].map((key) => <Skeleton key={key} className="aspect-[2/1] rounded-xl" />)}</div>
            ) : files.length === 0 ? (
              <p className="text-sm text-primary-text/70">{t('work.cover.libraryEmpty')}</p>
            ) : (
              <>
                <ul className={grid}>{files.map((file) => { const url = pictureAddress(file._id); return <Choice key={file._id} url={url} label={file.name} on={value === url} onPick={() => onPick(url)} /> })}</ul>
                {library.data.pages > 1 && <AdminPagination page={page} totalPages={library.data.pages} loading={library.loading} onPageChange={setPage} />}
              </>
            )}
          </section>
        )}
      </div>
    </Dialog>,
    document.querySelector('.admin-shell') ?? document.body,
  )
}
