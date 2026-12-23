// What partners made, in folders by campaign or batch, by partner, or by day, with what is still missing.
import { FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { getLibrary } from '../../../api/partnerContent.admin'
import { adminLibraryFolderPath } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { LibraryBy } from '../../../types/partnerContentAdmin'
import { useCT } from '../partners/content/helpers'
import { useApi } from '../partners/hub/hooks'
import { ErrorBlock, LoadingBlock, Pill, SectionCard, Segmented } from '../partners/hub/kit'
import { EmptyState } from '../ui/EmptyState'
import { FolderCard, folderGridClass } from './FolderCard'

const BYS: LibraryBy[] = ['task', 'partner', 'day']

export function PartnerFolders() {
  const { t, num, date } = useCT()
  const [by, setBy] = useState<LibraryBy>('task')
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
        <ul className={cn(folderGridClass, loading && 'opacity-60')}>
          {data.folders.map((folder) => (
            <FolderCard
              key={folder.key}
              to={adminLibraryFolderPath(by, folder.key)}
              name={by === 'day' ? date(folder.label) : folder.label}
              summary={`${t('content.library.files', { n: folder.count })}${folder.last ? ` · ${t('content.library.last', { d: date(folder.last) })}` : ''}`}
            >
              {folder.missing > 0 ? <span className="mt-1.5 inline-block"><Pill tone="warning">{t('content.library.missing', { n: folder.missing })}</Pill></span> : null}
            </FolderCard>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<FolderOpen size={22} aria-hidden />} title={t('content.library.empty')} description={t('content.library.emptyHelp')} />
      )}
    </div>
  )
}
