// src/pages/admin/AdminMediaPage.tsx: the media library. The store's own videos and what partners made, in one place.
import { Film, FolderPlus, Pencil, Search, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { createMediaFolder, deleteMediaFolder, getMediaFiles, renameMediaFolder } from '../../api/admin/media'
import { ConfirmDelete } from '../../components/admin/media/ConfirmDelete'
import { FileGrid } from '../../components/admin/media/FileGrid'
import { FolderCard, FolderCards } from '../../components/admin/media/FolderCard'
import { LibraryFrame, LibraryPlace, type LibrarySection } from '../../components/admin/media/LibraryFrame'
import { PartnerFolders } from '../../components/admin/media/PartnerFolders'
import { UploadDialog } from '../../components/admin/media/UploadDialog'
import { sizeText } from '../../components/admin/media/format'
import { useLibraryNav } from '../../components/admin/media/libraryNav'
import { MissingPicker } from '../../components/admin/partners/content/MissingPicker'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { ADMIN_MEDIA_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { loadUnfinishedUploads, onUploadDone } from '../../lib/mediaUploads'
import type { MediaFolder } from '../../types/mediaLibrary'

/** Name a new folder, or rename `folder`. */
function FolderNameDialog({ folder, onClose, onDone }: { folder?: MediaFolder; onClose: () => void; onDone: (id: string) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [name, setName] = useState(folder?.name ?? '')
  const [busy, setBusy] = useState(false)
  return (
    <Dialog
      open
      size="sm"
      title={t(folder ? 'admin.media.folder.rename' : 'admin.media.folder.new')}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton
            loading={busy}
            disabled={!name.trim()}
            onClick={() => {
              setBusy(true)
              const saved = folder ? renameMediaFolder(folder._id, name.trim()).then(() => folder._id) : createMediaFolder(name.trim()).then(({ data }) => data!._id)
              saved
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
        {({ id }) => <input id={id} autoFocus dir="auto" className={adminInputClass} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />}
      </AdminField>
    </Dialog>
  )
}

export function AdminMediaPage() {
  const { t } = useTranslation()
  const { can } = useAdminPermissions()
  const nav = useLibraryNav()
  const { seesStore, seesPartners, folders } = nav
  const editsStore = can('products', 'update')
  const editsPartners = can('partnerContent', 'update')

  const [params, setParams] = useSearchParams()
  const folderId = (seesStore && params.get('folder')) || ''
  const sections: LibrarySection[] = seesStore && seesPartners ? ['all', 'store', 'partners'] : [seesStore ? 'store' : 'partners']
  const section: LibrarySection = folderId ? 'store' : (sections.find((value) => value === params.get('tab')) ?? sections[0])
  const keyword = params.get('q') ?? ''
  const used = (['yes', 'no'] as const).find((value) => value === params.get('used'))
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [typed, setTyped] = useState(keyword)
  const [searched, setSearched] = useState(keyword)
  const [dialog, setDialog] = useState<'upload' | 'partnerFile' | 'create' | 'rename' | 'delete' | null>(null)

  // Opening another place drops the search, so its box empties too.
  if (searched !== keyword) {
    setSearched(keyword)
    if (!keyword) setTyped('')
  }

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

  const wanted = JSON.stringify([section, folderId, keyword, used, page])
  const loaded = useApi(
    async (signal) => {
      const response = await getMediaFiles({ source: section === 'all' ? undefined : section, folder: folderId || undefined, keyword, used, page }, { signal })
      return { ...response, data: { ...response.data!, wanted } }
    },
    [wanted],
  )
  // While another place loads, the last one's files are not its files.
  const files = loaded.data?.wanted === wanted ? loaded.data : null
  const folder = folders?.find((row) => row._id === folderId)
  // Folders sit above the files, until something narrower is asked for.
  const browsing = !folderId && !keyword && !used && page === 1

  function refresh() {
    nav.reload()
    loaded.reload()
  }
  useEffect(() => onUploadDone(refresh))
  useEffect(() => {
    if (editsStore || editsPartners) loadUnfinishedUploads().catch(() => undefined)
  }, [editsStore, editsPartners])

  const title = folder?.name ?? t(section === 'all' ? 'admin.media.nav.all' : `admin.media.source.${section}`)
  const error = loaded.error ?? nav.foldersError
  return (
    <>
      <LibraryFrame
        nav={nav}
        section={section}
        folder={folderId}
        toolbar={
          <>
            <div className="relative w-full sm:w-auto sm:min-w-56 sm:flex-1">
              <Search size={15} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" />
              <input type="search" className={cn(adminInputClass, 'ps-9')} value={typed} maxLength={100} onChange={(event) => setTyped(event.target.value)} placeholder={t('admin.media.search')} aria-label={t('admin.media.search')} />
            </div>
            <Select
              size="toolbar"
              triggerClassName="h-10! rounded-xl! px-3!"
              className="sm:w-48"
              value={used ?? 'any'}
              onValueChange={(value) => change({ used: value === 'any' ? '' : value })}
              aria-label={t('admin.media.used.label')}
              options={[
                { value: 'any', label: t('admin.media.used.any') },
                { value: 'yes', label: t('admin.media.used.yes') },
                { value: 'no', label: t('admin.media.used.no') },
              ]}
            />
            <div className="flex gap-2 max-sm:[&>*]:flex-1">
              {section === 'partners' ? (
                editsPartners ? <AdminButton onClick={() => setDialog('partnerFile')}><Upload size={15} aria-hidden />{t('admin.media.upload.partner')}</AdminButton> : null
              ) : editsStore ? (
                <>
                  <AdminButton variant="secondary" onClick={() => setDialog('create')}><FolderPlus size={15} aria-hidden />{t('admin.media.folder.new')}</AdminButton>
                  <AdminButton onClick={() => setDialog('upload')} disabled={!folders}><Upload size={15} aria-hidden />{t('admin.media.upload.title')}</AdminButton>
                </>
              ) : null}
            </div>
          </>
        }
      >
        <LibraryPlace
          title={title}
          note={folder ? t('admin.media.folderSummary', { count: folder.files, size: sizeText(folder.size) }) : undefined}
          back={folderId ? { to: `${ADMIN_MEDIA_PATH}?tab=store`, label: t('admin.media.allFolders') } : undefined}
          actions={
            folder ? (
              <>
                {editsStore ? <AdminButton size="sm" variant="ghost" onClick={() => setDialog('rename')}><Pencil size={14} aria-hidden />{t('admin.media.folder.rename')}</AdminButton> : null}
                {folder.files === 0 && can('products', 'delete') ? <AdminButton size="sm" variant="ghost" onClick={() => setDialog('delete')}><Trash2 size={14} aria-hidden />{t('admin.media.folder.delete')}</AdminButton> : null}
              </>
            ) : undefined
          }
        />

        {browsing && section !== 'partners' && folders?.length ? (
          <FolderCards rows={folders} label={t('admin.media.nav.folders')}>
            {(row) => <FolderCard key={row._id} to={`${ADMIN_MEDIA_PATH}?folder=${row._id}`} name={row.name} summary={t('admin.media.folderSummary', { count: row.files, size: sizeText(row.size) })} />}
          </FolderCards>
        ) : null}
        {browsing && section === 'partners' ? <PartnerFolders /> : null}

        {error ? (
          <EmptyState title={t('admin.media.loadFailed')} description={error} action={<AdminButton variant="secondary" onClick={refresh}>{t('admin.media.retry')}</AdminButton>} />
        ) : !files ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-busy>{[0, 1, 2, 3].map((key) => <Skeleton key={key} className="aspect-[4/5] rounded-2xl" />)}</div>
        ) : files.files.length ? (
          <>
            <FileGrid key={`${section}:${folderId}`} files={files.files} folders={folders} loading={loaded.loading} label={title} onChanged={refresh} />
            {files.pages > 1 ? <AdminPagination page={page} totalPages={files.pages} loading={loaded.loading} onPageChange={(next) => change({ page: String(next) })} /> : null}
          </>
        ) : keyword || used ? (
          <EmptyState icon={<Search size={22} aria-hidden />} title={t('admin.media.noMatch')} description={t('admin.media.noMatchHelp')} />
        ) : folderId ? (
          <EmptyState icon={<Film size={22} aria-hidden />} title={t('admin.media.folderEmpty')} description={t('admin.media.folderEmptyHelp')} />
        ) : section === 'partners' ? null : (
          <EmptyState icon={<Film size={22} aria-hidden />} title={t('admin.media.emptyTitle')} description={t('admin.media.emptyHelp')} />
        )}
      </LibraryFrame>

      {dialog === 'upload' && folders ? (
        <UploadDialog
          folders={folders}
          folder={folderId || undefined}
          onClose={() => setDialog(null)}
          onStarted={(id) => {
            nav.reload()
            setParams({ folder: id })
          }}
        />
      ) : null}
      {editsPartners ? <MissingPicker open={dialog === 'partnerFile'} onClose={() => setDialog(null)} onDone={refresh} /> : null}
      {dialog === 'create' || (dialog === 'rename' && folder) ? (
        <FolderNameDialog
          folder={dialog === 'rename' ? folder : undefined}
          onClose={() => setDialog(null)}
          onDone={(id) => {
            setDialog(null)
            nav.reload()
            setParams({ folder: id })
          }}
        />
      ) : null}
      {dialog === 'delete' && folder ? (
        <ConfirmDelete
          what={{ title: t('admin.media.folder.deleteTitle', { name: folder.name }), run: () => deleteMediaFolder(folder._id) }}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null)
            setParams({ tab: 'store' })
            nav.reload()
          }}
        />
      ) : null}
    </>
  )
}
