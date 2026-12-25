// Pick videos and pictures, choose the folder they are kept in, and send them. The uploads then go on in <UploadsPanel>.
import { Film, Image as ImageIcon, UploadCloud, X } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import { LIBRARY_ACCEPT, addUploads, isPictureFile } from '../../../lib/mediaUploads'
import type { MediaFolder } from '../../../types/mediaLibrary'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { Dialog } from '../ui/Dialog'
import { FolderField } from './FolderField'
import { isFolderChosen, resolveFolder } from './folderChoice'
import { sizeText } from './format'

interface UploadDialogProps {
  folders: readonly MediaFolder[]
  /** Folder chosen at the start. */
  folder?: string
  onClose: () => void
  onStarted?: (folder: string) => void
}

export function UploadDialog({ folders, folder, onClose, onStarted }: UploadDialogProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const inputId = useId()
  const [files, setFiles] = useState<File[]>([])
  const [choice, setChoice] = useState(() => folder ?? folders[0]?._id ?? '')
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)

  const add = (list: FileList | null) => setFiles((previous) => [...previous, ...Array.from(list ?? []).filter((file) => !previous.some((old) => old.name === file.name && old.size === file.size))])

  async function start() {
    setBusy(true)
    try {
      const id = await resolveFolder(choice)
      const refused = addUploads(files, { folder: id })
      if (refused.length) toast.error(t('admin.media.upload.notVideos'), refused.join('، '))
      onStarted?.(id)
      onClose()
    } catch (error) {
      toast.error(t('admin.media.upload.startFailed'), error instanceof Error ? error.message : undefined)
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      title={t('admin.media.upload.title')}
      description={t('admin.media.upload.help')}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" onClick={onClose} disabled={busy}>
            {t('admin.media.cancel')}
          </AdminButton>
          <AdminButton onClick={() => void start()} loading={busy} disabled={!files.length || !isFolderChosen(choice)}>
            {t('admin.media.upload.start', { count: files.length })}
          </AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            add(event.dataTransfer.files)
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
            dragging ? 'border-accent bg-accent/10' : 'border-primary-text/20 bg-primary-text/[0.03] hover:border-accent/60',
          )}
        >
          <input
            id={inputId}
            type="file"
            multiple
            accept={LIBRARY_ACCEPT}
            className="sr-only"
            onChange={(event) => {
              add(event.target.files)
              event.target.value = ''
            }}
          />
          <UploadCloud size={22} className="text-accent" aria-hidden />
          <span className="text-sm font-medium text-primary-text">{t('admin.media.upload.drop')}</span>
          <span className="text-xs text-secondary-text">{t('admin.media.upload.types')}</span>
        </label>
        {files.length ? (
          <ul className="flex flex-col gap-1.5">
            {files.map((file) => (
              <li key={`${file.name}-${file.size}`} className="flex items-center gap-2 text-sm text-primary-text">
                {isPictureFile(file) ? <ImageIcon size={15} aria-hidden className="shrink-0 text-secondary-text" /> : <Film size={15} aria-hidden className="shrink-0 text-secondary-text" />}
                <bdi className="min-w-0 flex-1 truncate">{file.name}</bdi>
                <span dir="ltr" className="shrink-0 text-xs text-secondary-text">{sizeText(file.size)}</span>
                <button type="button" onClick={() => setFiles(files.filter((row) => row !== file))} aria-label={t('admin.media.upload.remove', { name: file.name })} className={cn('flex size-8 items-center justify-center rounded-lg text-secondary-text hover:bg-primary-text/[0.06]', focusRingClasses)}>
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <FolderField folders={folders} value={choice} onChange={setChoice} />
      </div>
    </Dialog>
  )
}
