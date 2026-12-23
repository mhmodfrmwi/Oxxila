import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteMediaFile } from '../../../api/admin/media'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import type { MediaFile, MediaFolder } from '../../../types/mediaLibrary'
import { ConfirmDelete } from './ConfirmDelete'
import { AddToProductDialog, EditFileDialog } from './FileDialogs'
import { MediaCard } from './MediaCard'
import { ShareWithPartnersDialog } from './ShareWithPartnersDialog'
import { VideoPlayerDialog } from './VideoTile'

type Open = { what: 'play' | 'add' | 'share' | 'edit' | 'delete'; file: MediaFile }

interface FileGridProps {
  files: readonly MediaFile[]
  /** The store's folders, to move a video between them. */
  folders?: readonly MediaFolder[] | null
  loading?: boolean
  label?: string
  onChanged: () => void
}

/** The library's files with everything that can be done with one. */
export function FileGrid({ files, folders, loading, label, onChanged }: FileGridProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [open, setOpen] = useState<Open | null>(null)
  const close = () => setOpen(null)
  const done = () => {
    close()
    onChanged()
  }
  const ask = (what: Open['what'], file: MediaFile) => () => setOpen({ what, file })
  const file = open?.file

  return (
    <>
      <ul aria-label={label} className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5', loading && 'opacity-60')}>
        {files.map((row) => {
          const store = row.source === 'store'
          return (
            <MediaCard
              key={row._id}
              file={row}
              onPlay={ask('play', row)}
              onAdd={can('products', 'update') ? ask('add', row) : undefined}
              onShare={store && can('knowledge', 'update') ? ask('share', row) : undefined}
              onEdit={store && folders && can('products', 'update') ? ask('edit', row) : undefined}
              onDelete={store && can('products', 'delete') ? () => (row.products.length ? toast.error(t('admin.media.inUse'), t('admin.media.inUseHelp')) : setOpen({ what: 'delete', file: row })) : undefined}
            />
          )
        })}
      </ul>
      {open?.what === 'play' && file ? <VideoPlayerDialog video={file} onClose={close} /> : null}
      {open?.what === 'add' && file ? <AddToProductDialog file={file} onClose={close} onDone={done} /> : null}
      {open?.what === 'share' && file ? <ShareWithPartnersDialog file={file} onClose={close} onDone={done} /> : null}
      {open?.what === 'edit' && file && folders ? <EditFileDialog file={file} folders={folders} onClose={close} onDone={done} /> : null}
      {open?.what === 'delete' && file ? <ConfirmDelete what={{ title: t('admin.media.deleteTitle', { name: file.name }), run: () => deleteMediaFile(file._id) }} onClose={close} onDone={done} /> : null}
    </>
  )
}
