// src/pages/admin/AdminPartnerLibraryFolderPage.tsx — one folder: the files, what is still missing, download and upload.
import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { downloadFolderZip, getFolder } from '../../api/partnerContent.admin'
import { FileGrid } from '../../components/admin/media/FileGrid'
import { LibraryFrame, LibraryPlace } from '../../components/admin/media/LibraryFrame'
import { useLibraryNav } from '../../components/admin/media/libraryNav'
import { ErrorBlock, LoadingBlock } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useCT } from '../../components/admin/partners/content/helpers'
import { MissingPicker } from '../../components/admin/partners/content/MissingPicker'
import { UploadDialog } from '../../components/admin/partners/content/parts'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_MEDIA_PATH, adminContentPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ContentLite, LibraryBy } from '../../types/partnerContentAdmin'

export function AdminPartnerLibraryFolderPage() {
  const { by: byParam = 'task', key = '' } = useParams()
  const by = (['task', 'partner', 'day'].includes(byParam) ? byParam : 'task') as LibraryBy
  const nav = useLibraryNav()
  return (
    <LibraryFrame nav={nav} section="partners" folder={by === 'partner' ? key : undefined}>
      <FolderContents key={`${by}/${key}`} by={by} folder={key} onChanged={nav.reload} />
    </LibraryFrame>
  )
}

function FolderContents({ by, folder: key, onChanged }: { by: LibraryBy; folder: string; onChanged: () => void }) {
  const { t, err, date } = useCT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const [page, setPage] = useState(1)
  const [zipping, setZipping] = useState(false)
  const [pick, setPick] = useState(false)
  const [target, setTarget] = useState<ContentLite | null>(null)
  const { data, loading, reload } = useApi((signal) => getFolder(by, key, page, { signal }), [by, key, page])

  const refresh = () => {
    reload()
    onChanged()
  }
  if (!data) return loading ? <LoadingBlock /> : <ErrorBlock onRetry={reload} />
  const label = by === 'day' ? date(data.label) : data.label
  const total = data.pagination?.total ?? data.files.length
  // A partner's folder is split by what the work was for.
  const names = by === 'partner' ? [...new Set(data.files.map((f) => f.task ?? ''))] : ['']
  const groups = names.map((name) => ({ task: by === 'partner' ? name || t('content.noTask') : '', files: by === 'partner' ? data.files.filter((f) => (f.task ?? '') === name) : data.files }))
  async function zip() {
    setZipping(true)
    try {
      await downloadFolderZip(by, key, label)
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setZipping(false)
    }
  }
  return (
    <>
      <LibraryPlace
        title={label}
        note={t('content.library.folderSub', { files: total, missing: data.missing.length })}
        back={{ to: `${ADMIN_MEDIA_PATH}?tab=partners`, label: t('content.library.back') }}
        actions={
          <>
            <AdminButton variant="secondary" loading={zipping} disabled={total === 0} onClick={() => void zip()}><Download size={15} aria-hidden /> {t('content.library.zip')}</AdminButton>
            {canUpdate && <AdminButton onClick={() => setPick(true)}><Upload size={15} aria-hidden /> {t('content.upload.send')}</AdminButton>}
          </>
        }
      />

      {data.missing.length > 0 && (
        <section className="rounded-2xl bg-support-warning/10 px-4 py-3">
          <h3 className="text-sm font-bold text-primary-text">{t('content.library.missingTitle', { n: data.missing.length })}</h3>
          <ul className="flex flex-col divide-y divide-primary-text/[0.08]">
            {data.missing.map((m) => (
              <li key={m._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-sm text-primary-text">{m.partner?.name ?? '—'} · {t(`content.format.${m.format}`)}</span>
                <span className="flex gap-1.5">
                  <Link to={adminContentPath(m._id)} className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm text-accent hover:bg-accent/10">{t('content.details')}</Link>
                  {canUpdate && <AdminButton size="sm" onClick={() => setTarget(m)}><Upload size={14} aria-hidden /> {t('content.item.upload')}</AdminButton>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.files.length === 0 ? (
        <EmptyState bare title={t('content.library.folderEmpty')} />
      ) : (
        groups.map((g) => (
          <section key={g.task} aria-label={g.task || label} className="flex flex-col gap-3">
            {groups.length > 1 ? <h3 className="text-sm font-bold text-primary-text"><bdi>{g.task}</bdi> <span className="font-normal text-secondary-text tabular-nums">{g.files.length}</span></h3> : null}
            <FileGrid files={g.files} label={g.task || label} loading={loading} onChanged={refresh} />
          </section>
        ))
      )}
      {data.pagination && data.pagination.pages > 1 && <AdminPagination page={page} totalPages={data.pagination.pages} onPageChange={setPage} loading={loading} />}

      <UploadDialog open={target !== null} contentId={target?._id ?? null} title={t('content.library.uploadFor', { name: target?.partner?.name ?? '' })} onClose={() => setTarget(null)} onDone={refresh} />
      <MissingPicker open={pick} partner={by === 'partner' ? key : undefined} onClose={() => setPick(false)} onDone={refresh} />
    </>
  )
}
