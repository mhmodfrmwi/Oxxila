import { AlertTriangle, Download, FileText, Pencil, Plus, Share2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { mediaDownloadUrl, mediaUrl } from '../../../api/admin/media'
import { ADMIN_PRODUCTS_PATH, adminBatchPath, adminCampaignPath, adminContentPath } from '../../../config/routes'
import type { MediaFile } from '../../../types/mediaLibrary'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { useDateFmt } from '../partners/hub/hooks'
import { AdminButton } from '../ui/AdminButton'
import { adminButtonClasses } from '../ui/adminButtonStyles'
import { Dialog } from '../ui/Dialog'
import { sizeText } from './format'

interface FileDetailsDialogProps {
  file: MediaFile
  folderName?: string
  onClose: () => void
  /** Left out when this person may not. */
  onAdd?: () => void
  onShare?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

/** One file, large, with where it came from, where it is used, and what can be done with it. */
export function FileDetailsDialog({ file, folderName, onClose, onAdd, onShare, onEdit, onDelete }: FileDetailsDialogProps) {
  const { t, i18n } = useTranslation()
  const date = useDateFmt()
  const video = file.mime.startsWith('video/')
  const link = adminButtonClasses({ variant: 'secondary' })
  const facts = [
    [t('admin.media.info.from'), file.source === 'partners' ? [file.partner?.name, file.task].filter(Boolean).join(' · ') : (folderName ?? t('admin.media.source.store'))],
    [t('admin.media.info.size'), <bdi key="size" dir="ltr">{sizeText(file.size)}{file.width && file.height ? ` · ${file.width}×${file.height}` : ''}</bdi>],
    [t('admin.media.info.date'), date(file.createdAt)],
  ] as const
  return (
    <Dialog open size="xl" title={file.partner?.name ?? file.name} onClose={onClose}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="grid place-items-center overflow-hidden rounded-2xl bg-black">
          {video ? (
            <video src={mediaUrl(file.url)} poster={file.poster ? mediaUrl(file.poster) : undefined} controls playsInline preload="metadata" className="max-h-[42dvh] w-full object-contain md:max-h-[62dvh]" aria-label={file.name} />
          ) : (
            <img src={mediaUrl(file.url)} alt={file.name} className="max-h-[42dvh] w-full object-contain md:max-h-[62dvh]" />
          )}
        </div>
        <div className="flex flex-col gap-5">
          <dl className="flex flex-col gap-3 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-secondary-text">{label}</dt>
                <dd className="mt-0.5 break-words text-primary-text">{value}</dd>
              </div>
            ))}
            <div>
              <dt className="text-xs text-secondary-text">{t('admin.media.shownOn')}</dt>
              <dd className="mt-0.5 flex flex-col gap-1 text-primary-text">
                {file.covers.map((cover) => <Link key={cover._id} to={(cover.kind === 'batch' ? adminBatchPath : adminCampaignPath)(cover._id)} className="font-medium text-accent hover:underline">{t('admin.media.cover.of', { name: (i18n.language.startsWith('ar') ? cover.titleAr : cover.titleEn) || cover.titleAr })}</Link>)}
                {file.products.length
                  ? file.products.map((product) => <Link key={product._id} to={`${ADMIN_PRODUCTS_PATH}?open=${product._id}&section=videos`} className="font-medium text-accent hover:underline">{catalogDisplayName(product, i18n.language, 'product')}</Link>)
                  : file.covers.length ? null : t(video ? 'admin.media.used.no' : 'admin.media.cover.none')}
              </dd>
            </div>
          </dl>
          {file.shared ? <p className="text-sm font-medium text-support-success">{t('admin.media.share.on')}</p> : null}
          {file.hevc ? <p className="flex items-start gap-1.5 text-xs leading-5 text-support-warning"><AlertTriangle size={13} aria-hidden className="mt-1 shrink-0" />{t('admin.media.hevc')}</p> : null}
          <div className="mt-auto flex flex-col gap-2">
            {video && onAdd ? <AdminButton fullWidth onClick={onAdd}><Plus size={15} aria-hidden />{t('admin.media.addTo.button')}</AdminButton> : null}
            {onShare ? <AdminButton fullWidth variant="secondary" onClick={onShare}><Share2 size={15} aria-hidden />{t('admin.media.share.button')}</AdminButton> : null}
            {file.content ? <Link to={adminContentPath(file.content)} className={link}><FileText size={15} aria-hidden />{t('admin.media.details')}</Link> : null}
            <a href={mediaDownloadUrl(file.url)} download className={link}><Download size={15} aria-hidden />{t('admin.media.download')}</a>
            {onEdit ? <AdminButton fullWidth variant="secondary" onClick={onEdit}><Pencil size={15} aria-hidden />{t('admin.media.edit.title')}</AdminButton> : null}
            {onDelete ? <AdminButton fullWidth variant="danger" onClick={onDelete}><Trash2 size={15} aria-hidden />{t('admin.media.delete')}</AdminButton> : null}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
