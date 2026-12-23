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

/** Put a library video on a product's page. */
export function AddToProductDialog({ file, onClose, onDone }: { file: MediaFile; onClose: () => void; onDone: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [kind, setKind] = useState<ProductVideoKind>('ugc')
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open title={t('admin.media.addTo.title')} description={file.name} onClose={() => !busy && onClose()}>
      <div className="flex flex-col gap-4">
        <VideoKindPicker value={kind} onChange={setKind} />
        <ProductSearch
          disabled={busy}
          exclude={file.products.map((product) => product._id)}
          onPick={(product) => {
            setBusy(true)
            addProductVideo(product._id, file._id, kind)
              .then(() => {
                toast.success(t('admin.media.addTo.done', { product: catalogDisplayName(product, i18n.language, 'product') }))
                onDone()
              })
              .catch((error) => {
                toast.error(t('admin.media.addTo.failed'), reason(error))
                setBusy(false)
              })
          }}
        />
      </div>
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
