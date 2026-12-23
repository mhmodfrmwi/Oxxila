import { AlertTriangle, Download, FileText, Pencil, Plus, Share2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { mediaDownloadUrl, mediaUrl } from '../../../api/admin/media'
import { ADMIN_PRODUCTS_PATH, adminContentPath } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { MediaFile } from '../../../types/mediaLibrary'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { sizeText } from './format'
import { FilePicture, VideoTile } from './VideoTile'

const icon = cn('grid size-9 place-items-center rounded-lg text-secondary-text hover:bg-primary-text/[0.06] hover:text-primary-text', focusRingClasses)

interface MediaCardProps {
  file: MediaFile
  onPlay: () => void
  /** Left out when this person may not. */
  onAdd?: () => void
  onShare?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

/** A file of the library: what it is, where it came from, where it is used, and what can be done with it. */
export function MediaCard({ file, onPlay, onAdd, onShare, onEdit, onDelete }: MediaCardProps) {
  const { t, i18n } = useTranslation()
  const video = file.mime.startsWith('video/')
  const title = file.partner?.name ?? file.name
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-2.5" data-testid="library-file">
      {video ? (
        <VideoTile video={file} onPlay={onPlay} className="aspect-[3/4]" />
      ) : (
        <a href={mediaUrl(file.url)} target="_blank" rel="noreferrer" aria-label={t('admin.media.openPicture', { name: title })} className={cn('relative block aspect-[3/4] overflow-hidden rounded-xl bg-black', focusRingClasses)}>
          <FilePicture file={file} />
        </a>
      )}
      <div className="min-w-0 px-0.5">
        <p className="truncate text-sm font-semibold text-primary-text" title={title}><bdi>{title}</bdi></p>
        <p className="truncate text-xs leading-5 text-secondary-text">
          {file.source === 'partners' ? (file.task ?? t('admin.media.source.partners')) : t('admin.media.source.store')}
          {' · '}
          <bdi dir="ltr">{sizeText(file.size)}</bdi>
        </p>
        {file.products.length ? (
          <p className="mt-1 text-xs leading-5 text-secondary-text">
            {t('admin.media.shownOn')}{' '}
            {file.products.map((product, index) => (
              <span key={product._id}>
                {index ? '، ' : ''}
                <Link to={`${ADMIN_PRODUCTS_PATH}?open=${product._id}&section=videos`} className="font-medium text-accent hover:underline">{catalogDisplayName(product, i18n.language, 'product')}</Link>
              </span>
            ))}
          </p>
        ) : null}
        {file.shared ? <p className="mt-1 text-xs font-medium text-support-success">{t('admin.media.share.on')}</p> : null}
        {file.hevc ? <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-support-warning"><AlertTriangle size={13} aria-hidden className="mt-1 shrink-0" />{t('admin.media.hevc')}</p> : null}
      </div>
      <div className="mt-auto flex flex-col gap-1">
        {video && onAdd ? (
          <AdminButton size="sm" variant="secondary" fullWidth onClick={onAdd}>
            <Plus size={14} aria-hidden />
            {t('admin.media.addTo.button')}
          </AdminButton>
        ) : null}
        <div className="flex flex-wrap items-center">
          {onShare ? <button type="button" className={cn(icon, file.shared && 'text-accent')} onClick={onShare} title={t('admin.media.share.button')} aria-label={t('admin.media.share.aria', { name: title })}><Share2 size={15} aria-hidden /></button> : null}
          {file.content ? <Link to={adminContentPath(file.content)} className={icon} title={t('admin.media.details')} aria-label={t('admin.media.detailsAria', { name: title })}><FileText size={15} aria-hidden /></Link> : null}
          <a href={mediaDownloadUrl(file.url)} download className={icon} title={t('admin.media.download')} aria-label={t('admin.media.downloadAria', { name: title })}><Download size={15} aria-hidden /></a>
          {onEdit ? <button type="button" className={icon} onClick={onEdit} title={t('admin.media.edit.title')} aria-label={t('admin.media.edit.aria', { name: title })}><Pencil size={15} aria-hidden /></button> : null}
          {onDelete ? <button type="button" className={cn(icon, 'ms-auto hover:bg-support-error/10 hover:text-support-error')} onClick={onDelete} title={t('admin.media.delete')} aria-label={t('admin.media.deleteAria', { name: title })}><Trash2 size={15} aria-hidden /></button> : null}
        </div>
      </div>
    </li>
  )
}
