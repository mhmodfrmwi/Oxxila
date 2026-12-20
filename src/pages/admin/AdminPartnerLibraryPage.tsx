// src/pages/admin/AdminPartnerLibraryPage.tsx — the media library: the same files, grouped by task, partner or day.
import { Folder, FolderOpen, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getLibrary } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, Pill, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useCT } from '../../components/admin/partners/content/helpers'
import { MissingPicker } from '../../components/admin/partners/content/MissingPicker'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { adminLibraryFolderPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { LibraryBy } from '../../types/partnerContentAdmin'

const BYS: LibraryBy[] = ['task', 'partner', 'day']

export function AdminPartnerLibraryPage() {
  const { t, num, date } = useCT()
  const { can } = useAdminPermissions()
  const [by, setBy] = useState<LibraryBy>('task')
  const [pick, setPick] = useState(false)
  const { data, loading, error, reload } = useApi((signal) => getLibrary(by, { signal }), [by])
  const folders = data?.folders ?? []
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('content.library.title')}
        subtitle={data ? t('content.library.subtitle', { files: num(data.totals.files), missing: num(data.totals.missing) }) : t('content.library.subtitleLoading')}
        actions={can('partnerContent', 'update') ? <AdminButton onClick={() => setPick(true)}><Upload size={15} aria-hidden /> {t('content.library.upload')}</AdminButton> : undefined}
      />
      <Segmented<LibraryBy> value={by} onChange={setBy} label={t('content.library.by')} options={BYS.map((b) => ({ value: b, label: t(`content.library.by_${b}`) }))} />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}
      {data && folders.length === 0 && <SectionCard><EmptyState bare icon={<FolderOpen size={22} aria-hidden />} title={t('content.library.empty')} description={t('content.library.emptyHelp')} /></SectionCard>}
      {folders.length > 0 && (
        <ul className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-3', loading && 'opacity-60')}>
          {folders.map((f) => (
            <li key={f.key}>
              <Link to={adminLibraryFolderPath(by, f.key)} className="flex h-full items-start gap-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 transition-colors hover:border-accent/40 hover:bg-accent/5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Folder size={20} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-primary-text">{by === 'day' ? date(f.label) : f.label}</span>
                  <span className="mt-0.5 block text-xs text-primary-text/60">{t('content.library.files', { n: f.count })}{f.last ? ` · ${t('content.library.last', { d: date(f.last) })}` : ''}</span>
                  {f.missing > 0 && <span className="mt-1.5 inline-block"><Pill tone="warning">{t('content.library.missing', { n: f.missing })}</Pill></span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <MissingPicker open={pick} onClose={() => setPick(false)} onDone={reload} />
    </div>
  )
}
