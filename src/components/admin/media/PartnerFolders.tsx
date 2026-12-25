// What partners made, in a folder for every partner, or by campaign or batch, or by day, with what is still missing.
import { FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { getLibrary } from '../../../api/partnerContent.admin'
import { adminLibraryFolderPath } from '../../../config/routes'
import type { LibraryBy } from '../../../types/partnerContentAdmin'
import { useCT } from '../partners/content/helpers'
import { useApi } from '../partners/hub/hooks'
import { ErrorBlock, LoadingBlock, Pill, SectionCard, Segmented } from '../partners/hub/kit'
import { EmptyState } from '../ui/EmptyState'
import { FolderCards, PictureFolder } from './FolderCard'

const BYS: LibraryBy[] = ['partner', 'task', 'day']

export function PartnerFolders() {
  const { t, num, date } = useCT()
  const [by, setBy] = useState<LibraryBy>('partner')
  const { data, loading, error, reload } = useApi((signal) => getLibrary(by, { signal }), [by])
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<LibraryBy> value={by} onChange={setBy} label={t('content.library.by')} options={BYS.map((value) => ({ value, label: t(`content.library.by_${value}`) }))} />
        {data ? <p className="text-sm text-secondary-text">{t('content.library.subtitle', { files: num(data.totals.files), missing: num(data.totals.missing) })}</p> : null}
      </div>
      {!data ? (
        loading ? <LoadingBlock /> : error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : null
      ) : data.folders.length ? (
        <FolderCards key={by} rows={[...data.folders].sort((a, b) => Number(b.count > 0) - Number(a.count > 0))} label={t(`content.library.by_${by}`)}>
          {(folder) => (
            <PictureFolder
              key={folder.key}
              to={adminLibraryFolderPath(by, folder.key)}
              pictures={folder.pictures}
              name={by === 'day' ? date(folder.label) : folder.label}
              summary={`${t('content.library.files', { n: folder.count })}${folder.last ? ` · ${t('content.library.last', { d: date(folder.last) })}` : ''}`}
            >
              {folder.waiting > 0 ? <Pill tone="accent">{t('content.library.waiting', { n: folder.waiting })}</Pill> : null}
              {folder.missing > 0 ? <Pill tone="warning">{t('content.library.missing', { n: folder.missing })}</Pill> : null}
            </PictureFolder>
          )}
        </FolderCards>
      ) : (
        <EmptyState icon={<FolderOpen size={22} aria-hidden />} title={t('content.library.empty')} description={t('content.library.emptyHelp')} />
      )}
    </div>
  )
}
