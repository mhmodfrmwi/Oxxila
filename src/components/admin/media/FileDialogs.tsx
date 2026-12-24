import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addProductVideo, updateMediaFile } from '../../../api/admin/media'
import { useToast } from '../../../context/ToastContext'
import type { MediaFile, MediaFolder, ProductVideoKind } from '../../../types/mediaLibrary'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { Dialog } from '../ui/Dialog'
import { FolderField } from './FolderField'
import { isFolderChosen, resolveFolder } from './folderChoice'
import { ProductSearch } from './ProductSearch'
import { VideoKindPicker } from './VideoKindPicker'

const reason = (error: unknown) => (error instanceof Error ? error.message : undefined)

/** Put library videos on a product's page. */
export function AddToProductDialog({ files, onClose, onDone }: { files: readonly MediaFile[]; onClose: () => void; onDone: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [kind, setKind] = useState<ProductVideoKind>('ugc')
  // What an earlier try already put on a product, so trying again only adds the rest.
  const [added, setAdded] = useState<Record<string, string[]>>({})
  const missingOn = (product: string) => files.filter((file) => !file.products.some((row) => row._id === product) && !added[product]?.includes(file._id))
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open title={t(files.length > 1 ? 'admin.media.select.add' : 'admin.media.addTo.title')} description={files.map((file) => file.name).join('، ')} onClose={() => !busy && onClose()}>
      <div className="flex flex-col gap-4">
        <VideoKindPicker value={kind} onChange={setKind} />
        <ProductSearch
          disabled={busy}
          exclude={[...new Set(files.flatMap((file) => file.products.map((product) => product._id)))].filter((product) => !missingOn(product).length)}
          onPick={async (product) => {
            setBusy(true)
            const sent: string[] = []
            try {
              for (const file of missingOn(product._id)) {
                await addProductVideo(product._id, file._id, kind)
                sent.push(file._id)
              }
              toast.success(t('admin.media.addTo.done', { count: files.length, product: catalogDisplayName(product, i18n.language, 'product') }))
              onDone()
            } catch (error) {
              toast.error(t('admin.media.addTo.failed'), reason(error))
              setAdded({ ...added, [product._id]: [...(added[product._id] ?? []), ...sent] })
              setBusy(false)
            }
          }}
        />
      </div>
    </Dialog>
  )
}

/** Move several videos to one folder. */
export function MoveFilesDialog({ files, folders, onClose, onDone }: { files: readonly MediaFile[]; folders: readonly MediaFolder[]; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [folder, setFolder] = useState('')
  const [busy, setBusy] = useState(false)
  async function move() {
    setBusy(true)
    try {
      const target = await resolveFolder(folder)
      for (const file of files) if (file.folder !== target) await updateMediaFile(file._id, { folder: target })
      onDone()
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), reason(error))
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      title={t('admin.media.select.moveTitle', { count: files.length })}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" disabled={busy} onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton loading={busy} disabled={!isFolderChosen(folder)} onClick={() => void move()}>{t('admin.media.select.moveConfirm')}</AdminButton>
        </div>
      }
    >
      <FolderField folders={folders} value={folder} onChange={setFolder} />
    </Dialog>
  )
}

/** Rename a video or move it to another folder. */
export function EditFileDialog({ file, folders, onClose, onDone }: { file: MediaFile; folders: readonly MediaFolder[]; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [name, setName] = useState(file.name)
  const [folder, setFolder] = useState(file.folder ?? '')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true)
    try {
      await updateMediaFile(file._id, { name: name.trim(), folder: await resolveFolder(folder) })
      onDone()
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), reason(error))
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      title={t('admin.media.edit.title')}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" disabled={busy} onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton loading={busy} disabled={!name.trim() || !isFolderChosen(folder)} onClick={() => void save()}>{t('admin.media.save')}</AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminField label={t('admin.media.edit.name')}>
          {({ id }) => <input id={id} dir="auto" maxLength={200} className={adminInputClass} value={name} onChange={(event) => setName(event.target.value)} />}
        </AdminField>
        <FolderField folders={folders} value={folder} onChange={setFolder} />
      </div>
    </Dialog>
  )
}
