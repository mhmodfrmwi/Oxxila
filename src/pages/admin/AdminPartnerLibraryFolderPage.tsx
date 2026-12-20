// src/pages/admin/AdminPartnerLibraryFolderPage.tsx — one folder: the files, what is still missing, download and upload.
import { AlertTriangle, ArrowRight, Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { downloadFolderZip, getFolder } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, Pill, PartnerLink, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useCT } from '../../components/admin/partners/content/helpers'
import { MissingPicker } from '../../components/admin/partners/content/MissingPicker'
import { DownloadButton, MediaThumb, UploadDialog } from '../../components/admin/partners/content/parts'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_LIBRARY_PATH, adminContentPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ContentLite, LibraryBy } from '../../types/partnerContentAdmin'

export function AdminPartnerLibraryFolderPage() {
  const { by: byParam = 'task', key = '' } = useParams()
  const by = (['task', 'partner', 'day'].includes(byParam) ? byParam : 'task') as LibraryBy
  const { t, err, date } = useCT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const [page, setPage] = useState(1)
  const [zipping, setZipping] = useState(false)
  const [pick, setPick] = useState(false)
  const [target, setTarget] = useState<ContentLite | null>(null)
  const { data, loading, reload } = useApi((signal) => getFolder(by, key, page, { signal }), [by, key, page])

  const back = (
    <Link to={ADMIN_PARTNER_LIBRARY_PATH} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
      <ArrowRight size={14} className="ltr:rotate-180" aria-hidden /> {t('content.library.back')}
    </Link>
  )
  if (!data && loading) return <LoadingBlock />
  if (!data) return <div className="flex flex-col gap-4">{back}<SectionCard><ErrorBlock onRetry={reload} /></SectionCard></div>
  const label = by === 'day' ? date(data.label) : data.label
  const total = data.pagination?.total ?? data.files.length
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
    <div className="flex flex-col gap-5">
      {back}
      <AdminPageHeader
        title={label}
        subtitle={t('content.library.folderSub', { files: total, missing: data.missing.length })}
        actions={
          <>
            <AdminButton variant="secondary" loading={zipping} disabled={total === 0} onClick={() => void zip()}><Download size={15} aria-hidden /> {t('content.library.zip')}</AdminButton>
            {canUpdate && <AdminButton onClick={() => setPick(true)}><Upload size={15} aria-hidden /> {t('content.library.upload')}</AdminButton>}
          </>
        }
      />

      {data.missing.length > 0 && (
        <SectionCard title={t('content.library.missingTitle', { n: data.missing.length })}>
          <ul className="flex flex-col divide-y divide-primary-text/[0.08]">
            {data.missing.map((m) => (
              <li key={m._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-sm text-primary-text">{m.partner?.name ?? '—'} · {t(`content.format.${m.format}`)}</span>
                <span className="flex gap-1.5">
                  <Link to={adminContentPath(m._id)} className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm text-accent hover:bg-accent/10">{t('content.details')}</Link>
                  {canUpdate && <AdminButton size="sm" onClick={() => setTarget(m)}><Upload size={14} aria-hidden /> {t('content.uploads.upload')}</AdminButton>}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {data.files.length === 0 ? (
        <SectionCard><EmptyState bare title={t('content.library.folderEmpty')} /></SectionCard>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label={label}>
          {data.files.map((f) => (
            <li key={f.fileRef._id} className="flex flex-col gap-2.5 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-3" data-testid="library-file">
              <MediaThumb file={f.fileRef} alt={f.fileRef.name} className="aspect-[4/3] w-full" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-primary-text">{f.partner ? <PartnerLink id={f.partner._id} name={f.partner.name} /> : '—'}</p>
                <p className="truncate text-xs text-primary-text/55">{f.content ? `${t(`content.format.${f.content.format}`)} · ${f.content.task.label ?? t('content.noTask')}` : f.fileRef.name}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {f.adsOk ? <Pill tone="success">{t('content.library.adsOk')}</Pill> : <span className="inline-flex items-center gap-1 rounded-full bg-support-warning/12 px-2.5 py-0.5 text-xs font-medium text-support-warning"><AlertTriangle size={11} aria-hidden /> {t('content.needsPermission')}</span>}
              </div>
              <div className="flex gap-1.5">
                <DownloadButton file={f.fileRef} />
                {f.content && <Link to={adminContentPath(f.content._id)} className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm text-accent hover:bg-accent/10">{t('content.details')}</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data.pagination && data.pagination.pages > 1 && <AdminPagination page={page} totalPages={data.pagination.pages} onPageChange={setPage} loading={loading} />}

      <UploadDialog open={target !== null} contentId={target?._id ?? null} title={t('content.uploads.uploadFor', { name: target?.partner?.name ?? '' })} onClose={() => setTarget(null)} onDone={reload} />
      <MissingPicker open={pick} onClose={() => setPick(false)} onDone={reload} />
    </div>
  )
}
