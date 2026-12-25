import { Folder } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { mediaUrl } from '../../../api/admin/media'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'

const SHOWN = 6

/** Folders above the files; the first ones, so the files stay in sight. */
export function FolderCards<T>({ rows, label, children }: { rows: readonly T[]; label: string; children: (row: T) => ReactNode }) {
  const { t } = useTranslation()
  const [all, setAll] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2">
      <ul aria-label={label} className="grid w-full grid-cols-2 gap-2 sm:gap-2.5 xl:grid-cols-3">{(all ? rows : rows.slice(0, SHOWN)).map(children)}</ul>
      {rows.length > SHOWN ? <AdminButton size="sm" variant="ghost" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('admin.media.nav.fewer') : t('admin.media.nav.showAll', { n: rows.length })}</AdminButton> : null}
    </div>
  )
}

export function FolderCard({ to, name, summary, children }: { to: string; name: string; summary: string; children?: ReactNode }) {
  return (
    <li>
      <Link to={to} className={cn('flex h-full flex-wrap items-center gap-2.5 rounded-2xl bg-primary-text/[0.04] p-2.5 sm:gap-3 sm:p-3.5 transition-colors hover:bg-accent/10', focusRingClasses)}>
        <span className="grid size-9 shrink-0 sm:size-10 place-items-center rounded-full bg-accent/12 text-accent"><Folder size={18} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-primary-text" title={name}>{name}</span>
          <span className="mt-0.5 block text-xs text-secondary-text">{summary}</span>
        </span>
        {children}
      </Link>
    </li>
  )
}

/** A folder that shows what is in it: up to four pictures. */
export function PictureFolder({ to, name, summary, pictures, children }: { to: string; name: string; summary: string; pictures: readonly string[]; children?: ReactNode }) {
  return (
    <li>
      <Link to={to} className={cn('group flex h-full flex-col overflow-hidden rounded-2xl bg-primary-text/[0.04] transition-colors hover:bg-accent/10', focusRingClasses)}>
        <span aria-hidden className={cn('grid h-32 gap-0.5 overflow-hidden bg-accent/[0.07] sm:h-36', pictures.length > 1 && 'grid-cols-2', pictures.length > 2 && 'grid-rows-2')}>
          {pictures.length ? pictures.slice(0, 4).map((src, i) => <img key={src} src={mediaUrl(src)} alt="" loading="lazy" className={cn('size-full min-h-0 object-cover', pictures.length === 3 && i === 0 && 'row-span-2')} />) : <Folder size={30} className="m-auto text-accent" />}
        </span>
        <span className="flex flex-1 flex-col gap-1 p-3 sm:p-3.5">
          <span className="truncate text-sm font-semibold text-primary-text group-hover:text-accent" title={name}>{name}</span>
          <span className="text-xs text-secondary-text">{summary}</span>
          <span className="mt-1 flex flex-wrap gap-1.5 empty:hidden">{children}</span>
        </span>
      </Link>
    </li>
  )
}
