// src/pages/admin/AdminMediaPage.tsx: the media library. The store's own videos and what partners made, in one place.
import { ArrowRight, Film, FolderOpen, Pencil, Search, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { deleteMediaFolder, getMediaFiles, getMediaFolders, renameMediaFolder } from '../../api/admin/media'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ConfirmDelete } from '../../components/admin/media/ConfirmDelete'
import { FileGrid } from '../../components/admin/media/FileGrid'
import { FolderCard, folderGridClass } from '../../components/admin/media/FolderCard'
import { PartnerFolders } from '../../components/admin/media/PartnerFolders'
import { UploadDialog } from '../../components/admin/media/UploadDialog'
import { sizeText } from '../../components/admin/media/format'
import { MissingPicker } from '../../components/admin/partners/content/MissingPicker'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_MEDIA_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { loadUnfinishedUploads, onUploadDone } from '../../lib/mediaUploads'
import type { MediaFolder, MediaSource } from '../../types/mediaLibrary'

type Tab = 'all' | MediaSource

function RenameFolderDialog({ folder, onClose, onDone }: { folder: MediaFolder; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [name, setName] = useState(folder.name)
  const [busy, setBusy] = useState(false)
  return (
    <Dialog
      open
      size="sm"
      title={t('admin.media.folder.rename')}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton
            loading={busy}
            disabled={!name.trim()}
            onClick={() => {
              setBusy(true)
              renameMediaFolder(folder._id, name.trim())
                .then(onDone)
                .catch((error: Error) => {
                  toast.error(t('admin.media.saveFailed'), error.message)
                  setBusy(false)
                })
            }}
          >
            {t('admin.media.save')}
          </AdminButton>
        </div>
      }
    >
      <AdminField label={t('admin.media.folder.name')}>
        {({ id }) => <input id={id} className={adminInputClass} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />}
      </AdminField>
    </Dialog>
  )
}

export function AdminMediaPage() {
  const { t } = useTranslation()
  const { can } = useAdminPermissions()
  const seesStore = can('products', 'read')
  const seesPartners = can('partnerContent', 'read')
  const editsStore = can('products', 'update')
  const editsPartners = can('partnerContent', 'update')

  const [params, setParams] = useSearchParams()
  const folderId = (seesStore && params.get('folder')) || ''
  const tabs: Tab[] = seesStore && seesPartners ? ['all', 'store', 'partners'] : [seesStore ? 'store' : 'partners']
  const tab: Tab = folderId ? 'store' : (tabs.find((value) => value === params.get('tab')) ?? tabs[0])
  const keyword = params.get('q') ?? ''
  const used = (['yes', 'no'] as const).find((value) => value === params.get('used'))
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [typed, setTyped] = useState(keyword)
  const [dialog, setDialog] = useState<'upload' | 'partnerFile' | 'rename' | 'delete' | null>(null)

  const change = (next: Record<string, string>) =>
    setParams(
      (old) => {
        const all = new URLSearchParams(old)
        if (!('page' in next)) all.delete('page')
        for (const [key, value] of Object.entries(next)) {
          if (value) all.set(key, value)
          else all.delete(key)
        }
        return all
      },
      { replace: true },
    )
  useEffect(() => {
    if (typed.trim() === keyword) return
    const timer = window.setTimeout(() => change({ q: typed.trim() }), 300)
    return () => window.clearTimeout(timer)
  })

  // The store and the partners open on their folders; a search or a filter looks through every file.
  const showsFiles = tab === 'all' || Boolean(folderId || keyword || used)
  const wanted = JSON.stringify([tab, folderId, keyword, used, page])
  const folders = useApi(async (signal) => (seesStore ? getMediaFolders({ signal }) : { success: true, message: '', data: undefined }), [seesStore])
  const loaded = useApi(
    async (signal) => {
      if (!showsFiles) return { success: true, message: '', data: undefined }
      const response = await getMediaFiles({ source: tab === 'all' ? undefined : tab, folder: folderId || undefined, keyword, used, page }, { signal })
      return { ...response, data: { ...response.data!, wanted } }
    },
    [wanted],
  )
  // While another tab or folder loads, the last one's files are not its files.
  const files = loaded.data?.wanted === wanted ? loaded.data : null
  const folder = folders.data?.find((row) => row._id === folderId)

  function refresh() {
    if (seesStore) folders.reload()
    loaded.reload()
  }
  useEffect(() => onUploadDone(refresh))
  useEffect(() => {
    if (editsStore || editsPartners) loadUnfinishedUploads().catch(() => undefined)
  }, [editsStore, editsPartners])

  const error = loaded.error ?? (tab === 'store' ? folders.error : null)
  const waiting = showsFiles ? !files : tab === 'store' && !folders.data
  return (
    <>
      <AdminPageHeader
        title={folder?.name ?? t('admin.media.title')}
        subtitle={folder ? t('admin.media.folderSummary', { count: folder.files, size: sizeText(folder.size) }) : t('admin.media.subtitle')}
        actions={
          tab === 'partners' ? (
            editsPartners ? <AdminButton onClick={() => setDialog('partnerFile')}><Upload size={15} aria-hidden />{t('admin.media.upload.partner')}</AdminButton> : undefined
          ) : editsStore ? (
            <AdminButton onClick={() => setDialog('upload')} disabled={!folders.data}><Upload size={15} aria-hidden />{t('admin.media.upload.title')}</AdminButton>
          ) : undefined
        }
      />

      {folderId ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`${ADMIN_MEDIA_PATH}?tab=store`} className={cn('me-auto flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-medium text-accent hover:underline', focusRingClasses)}>
            <ArrowRight size={14} aria-hidden className="ltr:rotate-180" />
            {t('admin.media.allFolders')}
          </Link>
          {folder && editsStore ? <AdminButton size="sm" variant="ghost" onClick={() => setDialog('rename')}><Pencil size={14} aria-hidden />{t('admin.media.folder.rename')}</AdminButton> : null}
          {folder?.files === 0 && can('products', 'delete') ? <AdminButton size="sm" variant="ghost" onClick={() => setDialog('delete')}><Trash2 size={14} aria-hidden />{t('admin.media.folder.delete')}</AdminButton> : null}
        </div>
      ) : tabs.length > 1 ? (
        <AdminTabs<Tab> aria-label={t('admin.media.source.label')} value={tab} onChange={(next) => change({ tab: next === 'all' ? '' : next })} items={tabs.map((value) => ({ value, label: t(`admin.media.source.${value}`) }))} />
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={15} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" />
          <input type="search" className={cn(adminInputClass, 'ps-9')} value={typed} maxLength={100} onChange={(event) => setTyped(event.target.value)} placeholder={t('admin.media.search')} aria-label={t('admin.media.search')} />
        </div>
        <Select
          size="toolbar"
          className="sm:w-56"
          value={used ?? 'any'}
          onValueChange={(value) => change({ used: value === 'any' ? '' : value })}
          aria-label={t('admin.media.used.label')}
          options={[
            { value: 'any', label: t('admin.media.used.any') },
            { value: 'yes', label: t('admin.media.used.yes') },
            { value: 'no', label: t('admin.media.used.no') },
          ]}
        />
      </div>

      {error ? (
        <EmptyState title={t('admin.media.loadFailed')} description={error} action={<AdminButton variant="secondary" onClick={refresh}>{t('admin.media.retry')}</AdminButton>} />
      ) : waiting ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy>{[0, 1, 2, 3].map((key) => <Skeleton key={key} className={cn('rounded-2xl', showsFiles ? 'aspect-[3/4]' : 'h-20')} />)}</div>
      ) : !showsFiles ? (
        tab === 'partners' ? (
          <PartnerFolders />
        ) : folders.data?.length ? (
          <ul className={folderGridClass}>
            {folders.data.map((row) => <FolderCard key={row._id} to={`${ADMIN_MEDIA_PATH}?folder=${row._id}`} name={row.name} summary={t('admin.media.folderSummary', { count: row.files, size: sizeText(row.size) })} />)}
          </ul>
        ) : (
          <EmptyState icon={<FolderOpen size={22} aria-hidden />} title={t('admin.media.emptyTitle')} description={t('admin.media.emptyHelp')} />
        )
      ) : files?.files.length ? (
        <>
          <FileGrid files={files.files} folders={folders.data} loading={loaded.loading} label={folder?.name ?? t(`admin.media.source.${tab}`)} onChanged={refresh} />
          {files.pages > 1 ? <AdminPagination page={page} totalPages={files.pages} loading={loaded.loading} onPageChange={(next) => change({ page: String(next) })} /> : null}
        </>
      ) : keyword || used ? (
        <EmptyState icon={<Search size={22} aria-hidden />} title={t('admin.media.noMatch')} description={t('admin.media.noMatchHelp')} />
      ) : folderId ? (
        <EmptyState icon={<Film size={22} aria-hidden />} title={t('admin.media.folderEmpty')} description={t('admin.media.folderEmptyHelp')} />
      ) : (
        <EmptyState icon={<Film size={22} aria-hidden />} title={t('admin.media.emptyTitle')} description={t('admin.media.emptyHelp')} />
      )}

      {dialog === 'upload' && folders.data ? (
        <UploadDialog
          folders={folders.data}
          folder={folderId || undefined}
          onClose={() => setDialog(null)}
          onStarted={(id) => {
            folders.reload()
            setParams({ folder: id })
          }}
        />
      ) : null}
      {editsPartners ? <MissingPicker open={dialog === 'partnerFile'} onClose={() => setDialog(null)} onDone={refresh} /> : null}
      {dialog === 'rename' && folder ? <RenameFolderDialog folder={folder} onClose={() => setDialog(null)} onDone={() => { setDialog(null); refresh() }} /> : null}
      {dialog === 'delete' && folder ? (
        <ConfirmDelete
          what={{ title: t('admin.media.folder.deleteTitle', { name: folder.name }), run: () => deleteMediaFolder(folder._id) }}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null)
            setParams({ tab: 'store' })
            folders.reload()
          }}
        />
      ) : null}
    </>
  )
}
