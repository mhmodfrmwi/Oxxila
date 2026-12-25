import { FolderInput, Package, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteMediaFile } from '../../../api/admin/media'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import type { MediaFile, MediaFolder } from '../../../types/mediaLibrary'
import { AdminButton } from '../ui/AdminButton'
import { ConfirmDelete } from './ConfirmDelete'
import { AddToProductDialog, EditFileDialog, MoveFilesDialog } from './FileDialogs'
import { FileDetailsDialog } from './FileDetailsDialog'
import { FileTile } from './FileTile'
import { ShareWithPartnersDialog } from './ShareWithPartnersDialog'

type Open = { what: 'details' | 'add' | 'share' | 'edit' | 'move' | 'delete'; files: readonly MediaFile[] }

interface FileGridProps {
  files: readonly MediaFile[]
  /** The store's folders, to move a video between them. */
  folders?: readonly MediaFolder[] | null
  loading?: boolean
  label?: string
  onChanged: () => void
}

/** The library's files. A press opens one; selected ones are added, moved or deleted together. */
export function FileGrid({ files, folders, loading, label, onChanged }: FileGridProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [open, setOpen] = useState<Open | null>(null)
  const [picked, setPicked] = useState<readonly string[]>([])
  const canAdd = can('products', 'update')
  const canDelete = can('products', 'delete')

  // Another page or folder may have replaced the files since.
  const selected = files.filter((file) => picked.includes(file._id))
  const allStore = selected.every((file) => file.source === 'store')
  const allVideos = selected.every((file) => file.mime.startsWith('video/'))
  const close = () => setOpen(null)
  const done = () => {
    close()
    setPicked([])
    onChanged()
  }
  const askDelete = (rows: readonly MediaFile[]) => {
    if (rows.some((file) => file.products.length || file.covers.length)) toast.error(t('admin.media.inUse', { count: rows.length }), t('admin.media.inUseHelp'))
    else setOpen({ what: 'delete', files: rows })
  }
  async function remove(rows: readonly MediaFile[]) {
    try {
      for (const row of rows) await deleteMediaFile(row._id)
    } catch (error) {
      // Those before it are gone already.
      onChanged()
      throw error
    }
  }

  const file = open?.files[0]
  const store = file?.source === 'store'
  return (
    <>
      <ul aria-label={label} className={cn('grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5', loading && 'opacity-60')}>
        {files.map((row) => (
          <FileTile
            key={row._id}
            file={row}
            onOpen={() => setOpen({ what: 'details', files: [row] })}
            selected={picked.includes(row._id)}
            selecting={selected.length > 0}
            onSelect={canAdd || canDelete ? () => setPicked(picked.includes(row._id) ? picked.filter((id) => id !== row._id) : [...picked, row._id]) : undefined}
          />
        ))}
      </ul>

      {canAdd || canDelete ? (
        <div className={cn('border-t border-primary-text/10 pt-3', selected.length > 0 && 'sticky bottom-3 z-20 rounded-2xl border bg-[var(--admin-popover-bg)] p-3 shadow-xl')}>
          {selected.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="me-auto px-1 text-sm font-semibold text-primary-text" role="status">{t('admin.media.select.count', { count: selected.length })}</p>
              {canAdd && allVideos ? <AdminButton size="sm" onClick={() => setOpen({ what: 'add', files: selected })}><Package size={14} aria-hidden />{t('admin.media.select.add')}</AdminButton> : null}
              {canAdd && allStore && folders ? <AdminButton size="sm" variant="secondary" onClick={() => setOpen({ what: 'move', files: selected })}><FolderInput size={14} aria-hidden />{t('admin.media.select.move')}</AdminButton> : null}
              {canDelete && allStore ? <AdminButton size="sm" variant="danger" onClick={() => askDelete(selected)}><Trash2 size={14} aria-hidden />{t('admin.media.delete')}</AdminButton> : null}
              <AdminButton size="sm" variant="ghost" onClick={() => setPicked([])}><X size={14} aria-hidden />{t('admin.media.cancel')}</AdminButton>
            </div>
          ) : (
            <p className="text-xs text-secondary-text">{t('admin.media.select.hint')}</p>
          )}
        </div>
      ) : null}

      {open?.what === 'details' && file ? (
        <FileDetailsDialog
          file={file}
          folderName={folders?.find((row) => row._id === file.folder)?.name}
          onClose={close}
          onAdd={canAdd ? () => setOpen({ what: 'add', files: [file] }) : undefined}
          onShare={store && file.mime.startsWith('video/') && can('knowledge', 'update') ? () => setOpen({ what: 'share', files: [file] }) : undefined}
          onEdit={store && folders && canAdd ? () => setOpen({ what: 'edit', files: [file] }) : undefined}
          onDelete={store && canDelete ? () => askDelete([file]) : undefined}
        />
      ) : null}
      {open?.what === 'add' ? <AddToProductDialog files={open.files} onClose={close} onDone={done} /> : null}
      {open?.what === 'share' && file ? <ShareWithPartnersDialog file={file} onClose={close} onDone={done} /> : null}
      {open?.what === 'edit' && file && folders ? <EditFileDialog file={file} folders={folders} onClose={close} onDone={done} /> : null}
      {open?.what === 'move' && folders ? <MoveFilesDialog files={open.files} folders={folders} onClose={close} onDone={done} /> : null}
      {open?.what === 'delete' && file ? (
        <ConfirmDelete
          what={{ title: open.files.length > 1 ? t('admin.media.select.deleteTitle', { count: open.files.length }) : t('admin.media.deleteTitle', { name: file.name }), run: () => remove(open.files) }}
          onClose={close}
          onDone={done}
        />
      ) : null}
    </>
  )
}
