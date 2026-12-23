import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MediaFolder } from '../../../types/mediaLibrary'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { Select } from '../ui/Select'
import { folderNameOf, newFolder } from './folderChoice'

/** Where an upload is kept: a folder that exists, or a new name. `value` is resolved by `resolveFolder` (folderChoice.ts). */
export function FolderField({ folders, value, onChange }: { folders: readonly MediaFolder[]; value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation()
  const [naming, setNaming] = useState(!folders.length)

  if (naming) {
    return (
      <AdminField label={t('admin.media.folder.newName')}>
        {({ id }) => (
          <div className="flex gap-2">
            <input id={id} autoFocus maxLength={80} className={adminInputClass} value={folderNameOf(value)} onChange={(event) => onChange(newFolder(event.target.value))} />
            {folders.length ? (
              <AdminButton
                variant="ghost"
                onClick={() => {
                  setNaming(false)
                  onChange(folders[0]._id)
                }}
              >
                {t('admin.media.cancel')}
              </AdminButton>
            ) : null}
          </div>
        )}
      </AdminField>
    )
  }
  return (
    <AdminField label={t('admin.media.folder.saveIn')}>
      {({ id }) => (
        <div className="flex gap-2">
          <Select id={id} className="min-w-0 flex-1" size="toolbar" value={value} onValueChange={onChange} placeholder={t('admin.media.folder.choose')} options={folders.map((folder) => ({ value: folder._id, label: folder.name }))} />
          <AdminButton
            variant="secondary"
            onClick={() => {
              setNaming(true)
              onChange(newFolder(''))
            }}
          >
            {t('admin.media.folder.new')}
          </AdminButton>
        </div>
      )}
    </AdminField>
  )
}
